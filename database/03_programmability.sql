-- =====================================================
-- Perfume Match Database Programmability Objects
-- Vistas y Procedimientos Almacenados
-- SQL Server T-SQL Script
-- =====================================================

USE PerfumeMatchDB;
GO

-- =====================================================
-- Vista: vw_ResumenCatalogo
-- Resumen del catálogo de perfumes por familia aromática y enfoque
-- =====================================================
IF OBJECT_ID(N'dbo.vw_ResumenCatalogo', N'V') IS NOT NULL
BEGIN
    DROP VIEW dbo.vw_ResumenCatalogo;
    PRINT 'Vista vw_ResumenCatalogo eliminada para recreación.';
END
GO

CREATE VIEW dbo.vw_ResumenCatalogo AS
SELECT
    familia_aromatica,
    enfoque,
    COUNT(*) AS total_perfumes,
    COUNT(DISTINCT usuario_objetivo) AS tipos_usuario,
    STRING_AGG(usuario_objetivo, ', ') WITHIN GROUP (ORDER BY usuario_objetivo) AS usuarios_objetivo
FROM dbo.Perfumes
WHERE familia_aromatica IS NOT NULL
GROUP BY familia_aromatica, enfoque;
GO

PRINT 'Vista vw_ResumenCatalogo creada exitosamente.';
GO

-- =====================================================
-- Procedimiento Almacenado: sp_RegistrarAccesoGoogle
-- Registra o actualiza un usuario que accede mediante Google
-- =====================================================
IF OBJECT_ID(N'dbo.sp_RegistrarAccesoGoogle', N'P') IS NOT NULL
BEGIN
    DROP PROCEDURE dbo.sp_RegistrarAccesoGoogle;
    PRINT 'Procedimiento sp_RegistrarAccesoGoogle eliminado para recreación.';
END
GO

CREATE PROCEDURE dbo.sp_RegistrarAccesoGoogle
    @nombre NVARCHAR(50),
    @correo NVARCHAR(100),
    @google_id NVARCHAR(255)
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @usuario_id INT;
    DECLARE @metodo_acceso NVARCHAR(20) = 'google';

    -- Verificar si el usuario ya existe por correo
    SELECT @usuario_id = id FROM dbo.Usuarios WHERE correo = @correo;

    IF @usuario_id IS NULL
    BEGIN
        -- Usuario nuevo: insertar registro
        INSERT INTO dbo.Usuarios (
            nombre,
            correo,
            password_hash,
            google_id,
            metodo_acceso,
            fecha_registro,
            ultimo_acceso
        )
        VALUES (
            @nombre,
            @correo,
            NULL, -- password_hash es NULL para usuarios Google
            @google_id,
            @metodo_acceso,
            SYSDATETIME(),
            SYSDATETIME()
        );

        SET @usuario_id = SCOPE_IDENTITY();
    END
    ELSE
    BEGIN
        -- Usuario existente: actualizar google_id y ultimo_acceso
        UPDATE dbo.Usuarios
        SET
            google_id = @google_id,
            metodo_acceso = @metodo_acceso,
            ultimo_acceso = SYSDATETIME()
        WHERE id = @usuario_id;
    END

    -- Devolver los datos del usuario
    SELECT
        id,
        nombre,
        correo,
        metodo_acceso,
        fecha_registro,
        ultimo_acceso
    FROM dbo.Usuarios
    WHERE id = @usuario_id;
END
GO

PRINT 'Procedimiento sp_RegistrarAccesoGoogle creado exitosamente.';
GO

-- =====================================================
-- Procedimiento Almacenado: sp_ObtenerPerfumesPorFiltros
-- Obtiene perfumes del catálogo aplicando filtros opcionales
-- =====================================================
IF OBJECT_ID(N'dbo.sp_ObtenerPerfumesPorFiltros', N'P') IS NOT NULL
BEGIN
    DROP PROCEDURE dbo.sp_ObtenerPerfumesPorFiltros;
    PRINT 'Procedimiento sp_ObtenerPerfumesPorFiltros eliminado para recreación.';
END
GO

CREATE PROCEDURE dbo.sp_ObtenerPerfumesPorFiltros
    @buscar NVARCHAR(200) = NULL,
    @familia_aromatica NVARCHAR(100) = NULL,
    @enfoque NVARCHAR(50) = NULL,
    @usuario_objetivo NVARCHAR(20) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        id,
        nombre,
        seccion,
        familia_aromatica,
        enfoque,
        usuario_objetivo,
        presupuesto,
        ocasion,
        notas_salida,
        notas_corazon,
        notas_fondo,
        acordes_json,
        imagen,
        precio
    FROM dbo.Perfumes
    WHERE
        (@buscar IS NULL OR nombre LIKE '%' + @buscar + '%')
        AND (@familia_aromatica IS NULL OR familia_aromatica = @familia_aromatica)
        AND (@enfoque IS NULL OR enfoque = @enfoque)
        AND (@usuario_objetivo IS NULL OR usuario_objetivo = @usuario_objetivo)
    ORDER BY nombre;
END
GO

PRINT 'Procedimiento sp_ObtenerPerfumesPorFiltros creado exitosamente.';
GO

-- =====================================================
-- Procedimiento Almacenado: sp_ObtenerFavoritosUsuario
-- Obtiene los perfumes favoritos de un usuario
-- =====================================================
IF OBJECT_ID(N'dbo.sp_ObtenerFavoritosUsuario', N'P') IS NOT NULL
BEGIN
    DROP PROCEDURE dbo.sp_ObtenerFavoritosUsuario;
    PRINT 'Procedimiento sp_ObtenerFavoritosUsuario eliminado para recreación.';
END
GO

CREATE PROCEDURE dbo.sp_ObtenerFavoritosUsuario
    @usuario_id INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        p.id,
        p.nombre,
        p.familia_aromatica,
        p.enfoque,
        p.usuario_objetivo,
        p.presupuesto,
        p.ocasion,
        p.imagen,
        p.precio,
        f.fecha_guardado
    FROM dbo.Favoritos f
    INNER JOIN dbo.Perfumes p ON f.perfume_id = p.id
    WHERE f.usuario_id = @usuario_id
    ORDER BY f.fecha_guardado DESC;
END
GO

PRINT 'Procedimiento sp_ObtenerFavoritosUsuario creado exitosamente.';
GO

-- =====================================================
-- Procedimiento Almacenado: sp_ToggleFavorito
-- Agrega o elimina un perfume de los favoritos de un usuario
-- =====================================================
IF OBJECT_ID(N'dbo.sp_ToggleFavorito', N'P') IS NOT NULL
BEGIN
    DROP PROCEDURE dbo.sp_ToggleFavorito;
    PRINT 'Procedimiento sp_ToggleFavorito eliminado para recreación.';
END
GO

CREATE PROCEDURE dbo.sp_ToggleFavorito
    @usuario_id INT,
    @perfume_id INT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @es_favorito BIT = 0;

    -- Verificar si ya es favorito
    IF EXISTS (
        SELECT 1 FROM dbo.Favoritos
        WHERE usuario_id = @usuario_id AND perfume_id = @perfume_id
    )
    BEGIN
        -- Eliminar de favoritos
        DELETE FROM dbo.Favoritos
        WHERE usuario_id = @usuario_id AND perfume_id = @perfume_id;
        SET @es_favorito = 0;
    END
    ELSE
    BEGIN
        -- Agregar a favoritos
        INSERT INTO dbo.Favoritos (usuario_id, perfume_id, fecha_guardado)
        VALUES (@usuario_id, @perfume_id, SYSDATETIME());
        SET @es_favorito = 1;
    END

    SELECT @es_favorito AS es_favorito;
END
GO

PRINT 'Procedimiento sp_ToggleFavorito creado exitosamente.';
GO

PRINT '=====================================================';
PRINT 'Objetos de programabilidad creados exitosamente.';
PRINT '=====================================================';
