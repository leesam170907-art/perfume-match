# Perfume Match

Asistente personal de fragancias en Nicaragua. Nace con el propósito de guiarte hacia el perfume ideal analizando tus gustos, presupuesto y estilo de vida a través de un test interactivo.

## Características

- Catálogo de perfumes con filtrado por aroma, enfoque, usuario y presupuesto
- Sistema de recomendaciones personalizadas basado en un cuestionario interactivo
- Gestión de favoritos de perfumes
- Autenticación de usuarios con formulario y Google OAuth
- Historial de recomendaciones
- Base de datos SQL Server para persistencia de datos

## Stack Tecnológico

- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Backend**: Node.js, Express
- **Base de Datos**: Microsoft SQL Server
- **Autenticación**: JWT (JSON Web Tokens), Google OAuth 2.0

## Configuración de Base de Datos (SQL Server)

### Requisitos Previos

- Microsoft SQL Server instalado (puede ser SQL Server Express)
- SQL Server Management Studio (SSMS) o VS Code con extensión mssql
- Credenciales de acceso al servidor SQL Server

### Paso 1: Configurar Variables de Entorno

Crea un archivo `.env` en la raíz del proyecto basándote en `.env.example`:

```bash
cp .env.example .env
```

Edita `.env` con tus credenciales de SQL Server:

```env
DB_SERVER=localhost\SQLEXPRESS
DB_NAME=PerfumeMatchDB
DB_USER=sa
DB_PASSWORD=TU_PASSWORD
DB_ENCRYPT=true
DB_TRUST_SERVER_CERTIFICATE=true
JWT_SECRET=TU_SECRETO_JWT
GOOGLE_CLIENT_ID=TU_GOOGLE_CLIENT_ID.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=TU_GOOGLE_CLIENT_SECRET
```

### Paso 2: Ejecutar Scripts de Base de Datos

Hay tres opciones para ejecutar los scripts SQL:

#### Opción A: Desde SQL Server Management Studio (SSMS)

1. Abre SSMS y conéctate a tu instancia de SQL Server
2. Abre el archivo `database/01_schema.sql`
3. Ejecuta el script (F5 o botón Execute)
4. Repite para `database/02_seed.sql` y `database/03_programmability.sql`

#### Opción B: Desde VS Code con extensión mssql

1. Instala la extensión "SQL Server (mssql)" de Microsoft
2. Conéctate a tu instancia de SQL Server
3. Abre cada archivo SQL en la carpeta `database/`
4. Haz clic derecho y selecciona "Execute Query"

#### Opción C: Automáticamente al iniciar el servidor

El servidor Node.js (`server.js`) está configurado para ejecutar automáticamente los scripts si las tablas están vacías al iniciar:

```bash
npm start
```

### Descripción de los Scripts SQL

- **`database/01_schema.sql`**: Crea la base de datos `PerfumeMatchDB` y las tablas:
  - `Usuarios`: Información de usuarios y credenciales
  - `Perfumes`: Catálogo de perfumes
  - `Favoritos`: Relación entre usuarios y perfumes favoritos
  - `HistorialRecomendaciones`: Historial de recomendaciones por usuario

- **`database/02_seed.sql`**: Carga inicial del catálogo de perfumes (38 perfumes)

- **`database/03_programmability.sql`**: Crea objetos de programación:
  - Vista `vw_ResumenCatalogo`: Resumen del catálogo por familia aromática y enfoque
  - Procedimiento `sp_RegistrarAccesoGoogle`: Registra/actualiza usuarios de Google
  - Procedimiento `sp_ObtenerPerfumesPorFiltros`: Obtiene perfumes con filtros
  - Procedimiento `sp_ObtenerFavoritosUsuario`: Obtiene favoritos de un usuario
  - Procedimiento `sp_ToggleFavorito`: Agrega/elimina favoritos

## Instalación y Ejecución

### 1. Instalar Dependencias

```bash
npm install
```

Las dependencias requeridas son:
- `express`: Framework web
- `mssql`: Driver de SQL Server para Node.js
- `dotenv`: Gestión de variables de entorno
- `bcryptjs`: Hashing de contraseñas
- `jsonwebtoken`: Generación y verificación de JWT
- `google-auth-library`: Verificación de tokens de Google OAuth
- `xlsx`: Lectura de archivos Excel (para carga de catálogo)

### 2. Configurar Variables de Entorno

Asegúrate de haber creado el archivo `.env` con la configuración correcta (ver sección anterior).

### 3. Iniciar el Servidor

```bash
npm start
```

El servidor se iniciará en `http://localhost:3000`

### 4. Abrir la Aplicación

Abre tu navegador y navega a `http://localhost:3000`

## API Endpoints

### Autenticación

- `POST /api/auth/registro` - Registro de nuevo usuario
- `POST /api/auth/login` - Inicio de sesión con correo y contraseña
- `POST /api/auth/google` - Autenticación con Google OAuth
- `GET /api/auth/sesion` - Verificar sesión actual (requiere token)
- `DELETE /api/auth/logout` - Cerrar sesión

### Catálogo

- `GET /api/perfumes` - Obtener todos los perfumes (con filtros opcionales)
  - Query params: `buscar`, `familia_aromatica`, `enfoque`, `usuario_objetivo`
- `GET /api/catalogo/resumen` - Obtener resumen del catálogo

### Favoritos

- `GET /api/favoritos` - Obtener favoritos del usuario (requiere token)
- `POST /api/favoritos/toggle` - Agregar/eliminar favorito (requiere token)
  - Body: `{ "perfume_id": 1 }`

### Historial

- `POST /api/historial` - Guardar historial de recomendaciones (requiere token)
  - Body: `{ "criterios_json": {...}, "resultados_json": [...] }`
- `GET /api/historial` - Obtener historial del usuario (requiere token)

## Estructura del Proyecto

```
Perfume Match - copia/
├── database/              # Scripts SQL Server
│   ├── 01_schema.sql      # Esquema de base de datos
│   ├── 02_seed.sql        # Carga inicial de datos
│   └── 03_programmability.sql  # Vistas y procedimientos
├── *.html                 # Páginas HTML
├── styles.css             # Estilos CSS
├── server.js              # Servidor Node.js/Express
├── package.json           # Dependencias npm
├── .env.example           # Plantilla de variables de entorno
├── .gitignore             # Archivos ignorados por Git
└── README.md              # Este archivo
```

## Seguridad

- Las contraseñas se almacenan hasheadas con bcrypt
- Los tokens JWT tienen un tiempo de expiración configurable
- Las rutas protegidas requieren token válido en el header `Authorization`
- Validación estricta de inicio de sesión: rechaza usuarios no registrados
- Usuarios de Google no pueden iniciar sesión con contraseña (y viceversa)

## Configuración de Google OAuth

Para habilitar el inicio de sesión con Google:

1. Crea un proyecto en [Google Cloud Console](https://console.cloud.google.com/)
2. Habilita Google+ API
3. Crea credenciales OAuth 2.0 (Client ID)
4. Agrega `http://localhost:3000` como origen JavaScript autorizado
5. Copia el Client ID y Client Secret a tu archivo `.env`

## Misión y Visión

### Misión
Simplificar la elección del perfume ideal a nivel nacional en Nicaragua mediante un test interactivo, conectando a las personas con fragancias que se adapten perfectamente a su estilo de vida, ocasión y presupuesto.

### Visión
Convertirnos en la plataforma líder en Nicaragua para la recomendación y descubrimiento de perfumería (diseñador, árabe y de nicho), transformando la forma en que los nicaragüenses encuentran su firma olfativa.

## Soporte

Para problemas o preguntas, contacta al equipo de desarrollo.
