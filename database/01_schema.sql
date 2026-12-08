
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'PerfumeMatchDB')
BEGIN
    CREATE DATABASE PerfumeMatchDB;
    PRINT 'Base de datos PerfumeMatchDB creada exitosamente.';
END
ELSE
BEGIN
    PRINT 'La base de datos PerfumeMatchDB ya existe.';
END
GO

USE PerfumeMatchDB;
GO


IF OBJECT_ID(N'dbo.Usuarios', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Usuarios (
        id INT IDENTITY(1,1) PRIMARY KEY,
        nombre NVARCHAR(50) NOT NULL,
        correo NVARCHAR(100) NOT NULL UNIQUE,
        password_hash NVARCHAR(255) NULL,
        google_id NVARCHAR(255) NULL,
        telefono NVARCHAR(20) NULL,
        fecha_nacimiento DATE NULL,
        preferencia_fragancia NVARCHAR(20) NULL CHECK (preferencia_fragancia IN ('femenina', 'masculina', 'unisex')),
        nota_favorita NVARCHAR(100) NULL,
        metodo_acceso NVARCHAR(20) NOT NULL CHECK (metodo_acceso IN ('formulario', 'google')),
        fecha_registro DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        ultimo_acceso DATETIME2 NOT NULL DEFAULT SYSDATETIME()
    );

    -- Índice para búsquedas por correo
    CREATE INDEX IX_Usuarios_correo ON dbo.Usuarios(correo);

    -- Índice para búsquedas por google_id
    CREATE INDEX IX_Usuarios_google_id ON dbo.Usuarios(google_id);

    PRINT 'Tabla Usuarios creada exitosamente.';
END
ELSE
BEGIN
    PRINT 'La tabla Usuarios ya existe.';
END
GO

-- =====================================================
-- Tabla: Perfumes
-- =====================================================
IF OBJECT_ID(N'dbo.Perfumes', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Perfumes (
        id INT IDENTITY(1,1) PRIMARY KEY,
        nombre NVARCHAR(200) NOT NULL UNIQUE,
        seccion NVARCHAR(100) NULL,
        familia_aromatica NVARCHAR(100) NULL,
        enfoque NVARCHAR(50) NULL CHECK (enfoque IN ('disenador', 'nicho', 'arabe')),
        usuario_objetivo NVARCHAR(20) NULL CHECK (usuario_objetivo IN ('hombre', 'mujer', 'unisex')),
        presupuesto NVARCHAR(50) NULL,
        ocasion NVARCHAR(50) NULL,
        notas_salida NVARCHAR(MAX) NULL,
        notas_corazon NVARCHAR(MAX) NULL,
        notas_fondo NVARCHAR(MAX) NULL,
        acordes_json NVARCHAR(MAX) NULL,
        imagen NVARCHAR(255) NULL,
        precio NVARCHAR(50) NULL
    );

    -- Índices para búsquedas frecuentes
    CREATE INDEX IX_Perfumes_familia_aromatica ON dbo.Perfumes(familia_aromatica);
    CREATE INDEX IX_Perfumes_enfoque ON dbo.Perfumes(enfoque);
    CREATE INDEX IX_Perfumes_usuario_objetivo ON dbo.Perfumes(usuario_objetivo);
    CREATE INDEX IX_Perfumes_presupuesto ON dbo.Perfumes(presupuesto);

    PRINT 'Tabla Perfumes creada exitosamente.';
END
ELSE
BEGIN
    PRINT 'La tabla Perfumes ya existe.';
END
GO

-- =====================================================
-- Tabla: Favoritos
-- =====================================================
IF OBJECT_ID(N'dbo.Favoritos', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Favoritos (
        id INT IDENTITY(1,1) PRIMARY KEY,
        usuario_id INT NOT NULL,
        perfume_id INT NOT NULL,
        fecha_guardado DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        CONSTRAINT FK_Favoritos_Usuario FOREIGN KEY (usuario_id)
            REFERENCES dbo.Usuarios(id) ON DELETE CASCADE,
        CONSTRAINT FK_Favoritos_Perfume FOREIGN KEY (perfume_id)
            REFERENCES dbo.Perfumes(id) ON DELETE CASCADE,
        CONSTRAINT UQ_Favoritos_Usuario_Perfume UNIQUE (usuario_id, perfume_id)
    );

  
    CREATE INDEX IX_Favoritos_usuario_id ON dbo.Favoritos(usuario_id);

    PRINT 'Tabla Favoritos creada exitosamente.';
END
ELSE
BEGIN
    PRINT 'La tabla Favoritos ya existe.';
END
GO


IF OBJECT_ID(N'dbo.HistorialRecomendaciones', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.HistorialRecomendaciones (
        id INT IDENTITY(1,1) PRIMARY KEY,
        usuario_id INT NOT NULL,
        criterios_json NVARCHAR(MAX) NOT NULL,
        resultados_json NVARCHAR(MAX) NOT NULL,
        fecha_consulta DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        CONSTRAINT FK_HistorialRecomendaciones_Usuario FOREIGN KEY (usuario_id)
            REFERENCES dbo.Usuarios(id) ON DELETE CASCADE
    );

    
    CREATE INDEX IX_HistorialRecomendaciones_usuario_id ON dbo.HistorialRecomendaciones(usuario_id);
    CREATE INDEX IX_HistorialRecomendaciones_fecha_consulta ON dbo.HistorialRecomendaciones(fecha_consulta DESC);

    PRINT 'Tabla HistorialRecomendaciones creada exitosamente.';
END
ELSE
BEGIN
    PRINT 'La tabla HistorialRecomendaciones ya existe.';
END
GO

PRINT '=====================================================';
PRINT 'Esquema de base de datos completado exitosamente.';
PRINT '=====================================================';
