require('dotenv').config();
const express = require('express');
const path = require('path');
const mssql = require('mssql');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const fs = require('fs');
const cors = require('cors');
const XLSX = require('xlsx');

const app = express();
const PORT = process.env.PORT || 3000;

// Limpiar espacios en blanco de variables de entorno
const cleanEnv = (key) => process.env[key]?.trim() || '';

// Google OAuth Client
const googleClient = new OAuth2Client(cleanEnv('GOOGLE_CLIENT_ID'), cleanEnv('GOOGLE_CLIENT_SECRET'));

// SQL Server Configuration
const sqlConfig = {
    server: cleanEnv('DB_SERVER'),
    database: cleanEnv('DB_NAME'),
    user: cleanEnv('DB_USER'),
    password: cleanEnv('DB_PASSWORD'),
    options: {
        encrypt: cleanEnv('DB_ENCRYPT') === 'true',
        trustServerCertificate: true,
        enableArithAbort: true
    },
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    }
};

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));

// JWT Middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Token no proporcionado' });
    }

    jwt.verify(token, cleanEnv('JWT_SECRET'), (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Token inválido' });
        }
        req.user = user;
        next();
    });
};

// Database Connection Pool
let pool;

async function connectToDatabase() {
    try {
        pool = await mssql.connect(sqlConfig);
        console.log('Conectado a SQL Server:', sqlConfig.server);

        // Verificar si las tablas existen y están vacías
        const result = await pool.request().query('SELECT COUNT(*) as count FROM Perfumes');
        const count = result.recordset[0].count;

        if (count === 0) {
            console.log('Las tablas están vacías. Ejecutando scripts de inicialización...');
            await initializeDatabase();
        }
    } catch (err) {
        console.error('Error conectando a SQL Server:', err);
        throw err;
    }
}

async function initializeDatabase() {
    try {
        const schemaPath = path.join(__dirname, 'database', '01_schema.sql');
        const seedPath = path.join(__dirname, 'database', '02_seed.sql');
        const programmabilityPath = path.join(__dirname, 'database', '03_programmability.sql');

        if (fs.existsSync(schemaPath)) {
            const schemaSQL = fs.readFileSync(schemaPath, 'utf8');
            await pool.request().query(schemaSQL);
            console.log('Schema ejecutado correctamente');
        }

        if (fs.existsSync(seedPath)) {
            const seedSQL = fs.readFileSync(seedPath, 'utf8');
            await pool.request().query(seedSQL);
            console.log('Seed ejecutado correctamente');
        }

        if (fs.existsSync(programmabilityPath)) {
            const programmabilitySQL = fs.readFileSync(programmabilityPath, 'utf8');
            await pool.request().query(programmabilitySQL);
            console.log('Programmability ejecutado correctamente');
        }
    } catch (err) {
        console.error('Error inicializando base de datos:', err);
    }
}

// =====================================================
// Rutas de Configuración
// =====================================================

// Obtener configuración de Google OAuth
app.get('/api/config/google', (req, res) => {
    res.json({ clientId: cleanEnv('GOOGLE_CLIENT_ID') });
});

// =====================================================
// Rutas de Autenticación
// =====================================================

// Registro de usuario
app.post(['/api/auth/registro', '/api/auth/register'], async (req, res) => {
    try {
        const { nombre, correo, password, telefono, fecha_nacimiento, preferencia_fragancia, nota_favorita } = req.body;

        // Verificar si el correo ya existe
        const checkResult = await pool.request()
            .input('correo', mssql.NVarChar(100), correo)
            .query('SELECT id FROM Usuarios WHERE correo = @correo');

        if (checkResult.recordset.length > 0) {
            return res.status(400).json({ error: 'El correo electrónico ya está registrado' });
        }

        // Hashear contraseña
        const password_hash = await bcrypt.hash(password, 10);

        // Insertar usuario
        const insertResult = await pool.request()
            .input('nombre', mssql.NVarChar(50), nombre)
            .input('correo', mssql.NVarChar(100), correo)
            .input('password_hash', mssql.NVarChar(255), password_hash)
            .input('telefono', mssql.NVarChar(20), telefono || null)
            .input('fecha_nacimiento', mssql.Date, fecha_nacimiento || null)
            .input('preferencia_fragancia', mssql.NVarChar(20), preferencia_fragancia || null)
            .input('nota_favorita', mssql.NVarChar(100), nota_favorita || null)
            .input('metodo_acceso', mssql.NVarChar(20), 'formulario')
            .query(`
                INSERT INTO Usuarios (nombre, correo, password_hash, telefono, fecha_nacimiento, preferencia_fragancia, nota_favorita, metodo_acceso)
                VALUES (@nombre, @correo, @password_hash, @telefono, @fecha_nacimiento, @preferencia_fragancia, @nota_favorita, @metodo_acceso);
                SELECT SCOPE_IDENTITY() as id;
            `);

        const userId = insertResult.recordset[0].id;

        // Generar token JWT
        const token = jwt.sign(
            { id: userId, nombre, correo, metodo_acceso: 'formulario' },
            cleanEnv('JWT_SECRET'),
            { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
        );

        res.status(201).json({
            ok: true,
            message: 'Usuario registrado exitosamente',
            token,
            usuario: { id: userId, nombre, email: correo },
            user: { id: userId, nombre, correo, metodo_acceso: 'formulario' }
        });
    } catch (err) {
        console.error('Error en registro:', err);
        res.status(500).json({ error: 'Error al registrar usuario' });
    }
});

// Inicio de sesión (VALIDACIÓN ESTRICTA)
app.post('/api/auth/login', async (req, res) => {
    try {
        const { correo, password } = req.body;

        // Consultar usuario por correo
        const result = await pool.request()
            .input('correo', mssql.NVarChar(100), correo)
            .query('SELECT * FROM Usuarios WHERE correo = @correo');

        // RECHAZO ESTRICTO: Si no existe registro en SQL Server
        if (result.recordset.length === 0) {
            return res.status(401).json({
                error: 'No existe una cuenta registrada con este correo. Por favor crea una cuenta primero.'
            });
        }

        const user = result.recordset[0];

        // RECHAZO: Si el usuario fue creado con Google
        if (user.password_hash === null) {
            return res.status(401).json({
                error: 'Esta cuenta fue creada con Google. Por favor usa el botón "Continuar con Google" para iniciar sesión.'
            });
        }

        // Validar contraseña
        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
            return res.status(401).json({ error: 'Contraseña incorrecta' });
        }

        // Actualizar último acceso
        await pool.request()
            .input('correo', mssql.NVarChar(100), correo)
            .query('UPDATE Usuarios SET ultimo_acceso = SYSDATETIME() WHERE correo = @correo');

        // Generar token JWT
        const token = jwt.sign(
            { id: user.id, nombre: user.nombre, correo: user.correo, metodo_acceso: user.metodo_acceso },
            cleanEnv('JWT_SECRET'),
            { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
        );

        res.json({
            ok: true,
            message: 'Inicio de sesión exitoso',
            token,
            usuario: {
                id: user.id,
                nombre: user.nombre,
                email: user.correo
            },
            user: {
                id: user.id,
                nombre: user.nombre,
                correo: user.correo,
                metodo_acceso: user.metodo_acceso
            }
        });
    } catch (err) {
        console.error('Error en login:', err);
        res.status(500).json({ error: 'Error al iniciar sesión' });
    }
});

// Google OAuth
app.post('/api/auth/google', async (req, res) => {
    try {
        const { credential } = req.body;

        // Verificar token con Google
        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: cleanEnv('GOOGLE_CLIENT_ID')
        });

        const payload = ticket.getPayload();
        const { name, email, sub: google_id } = payload;

        // Buscar usuario por correo o google_id
        const checkResult = await pool.request()
            .input('correo', mssql.NVarChar(100), email)
            .input('google_id', mssql.NVarChar(255), google_id)
            .query('SELECT id FROM Usuarios WHERE correo = @correo OR google_id = @google_id');

        let user;

        if (checkResult.recordset.length > 0) {
            // Usuario existente: actualizar google_id y ultimo_acceso
            const userId = checkResult.recordset[0].id;
            const updateResult = await pool.request()
                .input('id', mssql.Int, userId)
                .input('google_id', mssql.NVarChar(255), google_id)
                .query(`
                    UPDATE Usuarios
                    SET google_id = @google_id, ultimo_acceso = SYSDATETIME()
                    OUTPUT INSERTED.id, INSERTED.nombre, INSERTED.correo, INSERTED.metodo_acceso
                    WHERE id = @id
                `);
            user = updateResult.recordset[0];
        } else {
            // Usuario nuevo: insertar con metodo_acceso 'google'
            const insertResult = await pool.request()
                .input('nombre', mssql.NVarChar(50), name)
                .input('correo', mssql.NVarChar(100), email)
                .input('google_id', mssql.NVarChar(255), google_id)
                .query(`
                    INSERT INTO Usuarios (nombre, correo, google_id, metodo_acceso, password_hash)
                    OUTPUT INSERTED.id, INSERTED.nombre, INSERTED.correo, INSERTED.metodo_acceso
                    VALUES (@nombre, @correo, @google_id, 'google', NULL)
                `);
            user = insertResult.recordset[0];
        }

        // Generar token JWT
        const token = jwt.sign(
            { id: user.id, nombre: user.nombre, correo: user.correo, metodo_acceso: user.metodo_acceso },
            cleanEnv('JWT_SECRET'),
            { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
        );

        res.json({
            ok: true,
            message: 'Autenticación con Google exitosa',
            token,
            usuario: {
                id: user.id,
                nombre: user.nombre,
                email: user.correo
            },
            user
        });
    } catch (err) {
        console.error('Error en Google auth:', err);
        res.status(500).json({ error: 'Error al autenticar con Google' });
    }
});

// Verificar sesión
app.get('/api/auth/sesion', authenticateToken, async (req, res) => {
    try {
        const result = await pool.request()
            .input('id', mssql.Int, req.user.id)
            .query('SELECT id, nombre, correo, metodo_acceso, fecha_registro, ultimo_acceso FROM Usuarios WHERE id = @id');

        if (result.recordset.length === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        res.json({ ok: true, user: result.recordset[0] });
    } catch (err) {
        console.error('Error verificando sesión:', err);
        res.status(500).json({ error: 'Error al verificar sesión' });
    }
});

// Cerrar sesión
app.delete('/api/auth/logout', (req, res) => {
    res.json({ message: 'Sesión cerrada exitosamente' });
});

// =====================================================
// Rutas de Catálogo
// =====================================================

// Obtener todos los perfumes (con filtros opcionales)
app.get('/api/perfumes', async (req, res) => {
    try {
        const { buscar, familia_aromatica, enfoque, usuario_objetivo } = req.query;

        const result = await pool.request()
            .input('buscar', mssql.NVarChar(200), buscar || null)
            .input('familia_aromatica', mssql.NVarChar(100), familia_aromatica || null)
            .input('enfoque', mssql.NVarChar(50), enfoque || null)
            .input('usuario_objetivo', mssql.NVarChar(20), usuario_objetivo || null)
            .query(`
                SELECT id, nombre, seccion, familia_aromatica, enfoque, usuario_objetivo,
                       presupuesto, ocasion, notas_salida, notas_corazon, notas_fondo,
                       acordes_json, imagen, precio
                FROM Perfumes
                WHERE (@buscar IS NULL OR nombre LIKE '%' + @buscar + '%')
                  AND (@familia_aromatica IS NULL OR familia_aromatica = @familia_aromatica)
                  AND (@enfoque IS NULL OR enfoque = @enfoque)
                  AND (@usuario_objetivo IS NULL OR usuario_objetivo = @usuario_objetivo)
                ORDER BY nombre
            `);

        // Sanea acordes_json: el frontend hace JSON.parse() sin try/catch;
        // un valor inválido rompería el renderizado de recomendaciones
        const perfumes = result.recordset.map(function(p) {
            if (p.acordes_json) {
                try {
                    JSON.parse(p.acordes_json);
                } catch (e) {
                    p.acordes_json = '[]';
                }
            }
            return p;
        });

        res.json({ perfumes: perfumes });
    } catch (err) {
        console.error('Error obteniendo perfumes:', err);
        res.status(500).json({ error: 'Error al obtener perfumes' });
    }
});

// =====================================================
// Rutas de Favoritos
// =====================================================

// Obtener favoritos del usuario
app.get('/api/favoritos', authenticateToken, async (req, res) => {
    try {
        const result = await pool.request()
            .input('usuario_id', mssql.Int, req.user.id)
            .query(`
                SELECT p.id, p.nombre, p.familia_aromatica, p.enfoque, p.usuario_objetivo,
                       p.presupuesto, p.ocasion, p.imagen, p.precio, f.fecha_guardado
                FROM Favoritos f
                INNER JOIN Perfumes p ON f.perfume_id = p.id
                WHERE f.usuario_id = @usuario_id
                ORDER BY f.fecha_guardado DESC
            `);

        res.json({ favoritos: result.recordset });
    } catch (err) {
        console.error('Error obteniendo favoritos:', err);
        res.status(500).json({ error: 'Error al obtener favoritos' });
    }
});

// Toggle favorito (agregar/eliminar)
app.post('/api/favoritos/toggle', authenticateToken, async (req, res) => {
    try {
        const { perfume_id } = req.body;

        const existsResult = await pool.request()
            .input('usuario_id', mssql.Int, req.user.id)
            .input('perfume_id', mssql.Int, perfume_id)
            .query('SELECT 1 AS existe FROM Favoritos WHERE usuario_id = @usuario_id AND perfume_id = @perfume_id');

        let esFavorito;

        if (existsResult.recordset.length > 0) {
            await pool.request()
                .input('usuario_id', mssql.Int, req.user.id)
                .input('perfume_id', mssql.Int, perfume_id)
                .query('DELETE FROM Favoritos WHERE usuario_id = @usuario_id AND perfume_id = @perfume_id');
            esFavorito = 0;
        } else {
            await pool.request()
                .input('usuario_id', mssql.Int, req.user.id)
                .input('perfume_id', mssql.Int, perfume_id)
                .query('INSERT INTO Favoritos (usuario_id, perfume_id, fecha_guardado) VALUES (@usuario_id, @perfume_id, SYSDATETIME())');
            esFavorito = 1;
        }

        res.json({ es_favorito: esFavorito });
    } catch (err) {
        console.error('Error toggle favorito:', err);
        res.status(500).json({ error: 'Error al actualizar favoritos' });
    }
});

// =====================================================
// Rutas de Historial
// =====================================================

// Guardar historial de recomendaciones
app.post('/api/historial', authenticateToken, async (req, res) => {
    try {
        const { criterios_json, resultados_json } = req.body;

        await pool.request()
            .input('usuario_id', mssql.Int, req.user.id)
            .input('criterios_json', mssql.NVarChar(mssql.MAX), JSON.stringify(criterios_json))
            .input('resultados_json', mssql.NVarChar(mssql.MAX), JSON.stringify(resultados_json))
            .query(`
                INSERT INTO HistorialRecomendaciones (usuario_id, criterios_json, resultados_json)
                VALUES (@usuario_id, @criterios_json, @resultados_json)
            `);

        res.status(201).json({ message: 'Historial guardado exitosamente' });
    } catch (err) {
        console.error('Error guardando historial:', err);
        res.status(500).json({ error: 'Error al guardar historial' });
    }
});

// Obtener historial del usuario
app.get('/api/historial', authenticateToken, async (req, res) => {
    try {
        const result = await pool.request()
            .input('usuario_id', mssql.Int, req.user.id)
            .query(`
                SELECT id, criterios_json, resultados_json, fecha_consulta
                FROM HistorialRecomendaciones
                WHERE usuario_id = @usuario_id
                ORDER BY fecha_consulta DESC
            `);

        res.json({ historial: result.recordset });
    } catch (err) {
        console.error('Error obteniendo historial:', err);
        res.status(500).json({ error: 'Error al obtener historial' });
    }
});

// =====================================================
// Ruta de resumen del catálogo
// =====================================================
app.get('/api/catalogo/resumen', async (req, res) => {
    try {
        const result = await pool.request().query(`
            SELECT familia_aromatica, enfoque, COUNT(*) AS total_perfumes,
                   COUNT(DISTINCT usuario_objetivo) AS tipos_usuario,
                   STRING_AGG(usuario_objetivo, ', ') WITHIN GROUP (ORDER BY usuario_objetivo) AS usuarios_objetivo
            FROM Perfumes
            WHERE familia_aromatica IS NOT NULL
            GROUP BY familia_aromatica, enfoque
        `);
        res.json({ resumen: result.recordset });
    } catch (err) {
        console.error('Error obteniendo resumen:', err);
        res.status(500).json({ error: 'Error al obtener resumen del catálogo' });
    }
});

// =====================================================
// Iniciar servidor
// =====================================================
connectToDatabase().then(() => {
    app.listen(PORT, () => {
        console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
    });
}).catch(err => {
    console.error('No se pudo iniciar el servidor:', err);
    process.exit(1);
});
