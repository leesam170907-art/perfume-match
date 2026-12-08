-- =====================================================
-- Perfume Match Database Seed Script
-- Carga inicial del catálogo de perfumes
-- SQL Server T-SQL Script
-- =====================================================

USE PerfumeMatchDB;
GO

-- Verificar si ya hay datos en la tabla Perfumes
DECLARE @count INT;
SELECT @count = COUNT(*) FROM dbo.Perfumes;

IF @count = 0
BEGIN
    PRINT 'Iniciando carga del catálogo de perfumes...';

    -- Insertar perfumes desde el catálogo existente
    -- Los datos se basan en el catálogo actual del proyecto

    INSERT INTO dbo.Perfumes (nombre, familia_aromatica, enfoque, usuario_objetivo, presupuesto, ocasion, imagen, precio)
    VALUES
    (N'Terre d''Hermès', N'amaderado', N'disenador', N'hombre', N'70-100', N'diario', N'terre dhermes.jpg', N'$70 - $100'),
    (N'Tom Ford Oud Wood', N'amaderado', N'nicho', N'hombre', N'100+', N'especiales', N'tom ford.jpg', N'Más de $100'),
    (N'Lattafa Oud for Glory', N'amaderado', N'arabe', N'hombre', N'20-40', N'fiestas', N'Lattafa Oud for Glory.png', N'$20 - $40'),
    (N'Bleu de Chanel (Parfum)', N'amaderado', N'disenador', N'hombre', N'100+', N'citas', N'Bleu de Chanel (Parfum).jpg', N'Más de $100'),
    (N'Maison Margiela By the Fireplace', N'amaderado', N'nicho', N'mujer', N'100+', N'citas', N'Maison Margiela By the Fireplace.jpg', N'Más de $100'),
    (N'Acqua di Giò Profondo', N'citrico', N'disenador', N'hombre', N'70-100', N'diario', N'Acqua di Giò Profondo.jpg', N'$70 - $100'),
    (N'Dolce & Gabbana Light Blue', N'citrico', N'disenador', N'mujer', N'40-70', N'diario', N'Dolce & Gabbana Light Blue.jpg', N'$40 - $70'),
    (N'Armaf Club de Nuit Intense Man', N'citrico', N'arabe', N'hombre', N'20-40', N'fiestas', N'Armaf Club de Nuit Intense Man.jpg', N'$20 - $40'),
    (N'Xerjoff Nio', N'citrico', N'nicho', N'hombre', N'100+', N'especiales', N'Xerjoff Nio.png', N'Más de $100'),
    (N'Versace Pour Homme', N'citrico', N'disenador', N'hombre', N'40-70', N'diario', N'Versace Pour Homme.jpg', N'$40 - $70'),
    (N'Jean Paul Gaultier Le Male Le Parfum', N'dulce', N'disenador', N'hombre', N'70-100', N'citas', N'Jean Paul Gaultier Le Male Le Parfum.jpeg', N'$70 - $100'),
    (N'Ariana Grande Cloud', N'dulce', N'disenador', N'mujer', N'20-40', N'diario', N'Ariana Grande Cloud.jpeg', N'$20 - $40'),
    (N'Lattafa Khamrah', N'dulce', N'arabe', N'unisex', N'20-40', N'citas', N'Lattafa Khamrah.jpg', N'$20 - $40'),
    (N'Yves Saint Laurent Black Opium', N'dulce', N'disenador', N'mujer', N'100+', N'fiestas', N'Yves Saint Laurent Black Opium.jpg', N'Más de $100'),
    (N'Parfums de Marly Delina Exclusif', N'dulce', N'nicho', N'mujer', N'100+', N'especiales', N'Parfums de Marly Delina Exclusif.jpg', N'Más de $100'),
    (N'Nautica Voyage', N'fresco', N'disenador', N'hombre', N'20-40', N'diario', N'Nautica Voyage.png', N'$20 - $40'),
    (N'Jo Malone Wood Sage & Sea Salt', N'fresco', N'nicho', N'mujer', N'70-100', N'diario', N'Jo Malone Wood Sage & Sea Salt.jpg', N'$70 - $100'),
    (N'Rasasi Hawas', N'fresco', N'arabe', N'hombre', N'40-70', N'fiestas', N'Rasasi Hawas.jpg', N'$40 - $70'),
    (N'Issey Miyake L''Eau d''Issey', N'fresco', N'disenador', N'mujer', N'40-70', N'diario', N'Issey Miyake L''Eau d''Issey.jpg', N'$40 - $70'),
    (N'Davidoff Cool Water', N'fresco', N'disenador', N'hombre', N'20-40', N'diario', N'Davidoff Cool Water.jpg', N'$20 - $40'),
    (N'Dior Sauvage Elixir', N'intenso', N'disenador', N'hombre', N'100+', N'citas', N'Dior Sauvage Elixir.jpg', N'Más de $100'),
    (N'Afnan Supremacy Not Only Intense', N'intenso', N'arabe', N'hombre', N'40-70', N'fiestas', N'Afnan Supremacy Not Only Intense.jpg', N'$40 - $70'),
    (N'Tom Ford Tobacco Vanille', N'intenso', N'nicho', N'unisex', N'100+', N'especiales', N'Tom Ford Tobacco Vanille.jpg', N'Más de $100'),
    (N'Mugler Alien', N'intenso', N'disenador', N'mujer', N'70-100', N'fiestas', N'Mugler Alien.png', N'$70 - $100'),
    (N'Lattafa Asad', N'intenso', N'arabe', N'hombre', N'20-40', N'citas', N'Lattafa Asad.png', N'$20 - $40'),
    (N'Carolina Herrera Good Girl', N'floral', N'disenador', N'mujer', N'100+', N'citas', N'Carolina Herrera Good Girl.jpg', N'Más de $100'),
    (N'Lancôme La Vie Est Belle', N'floral', N'disenador', N'mujer', N'70-100', N'diario', N'Lancôme La Vie Est Belle.jpg', N'$70 - $100'),
    (N'Swiss Arabian Shaghaf Oud', N'floral', N'arabe', N'mujer', N'20-40', N'especiales', N'Swiss Arabian Shaghaf Oud.jpg', N'$20 - $40'),
    (N'Gucci Bloom', N'floral', N'disenador', N'mujer', N'70-100', N'diario', N'Gucci Bloom.png', N'$70 - $100'),
    (N'Afnan 9PM', N'dulce', N'arabe', N'hombre', N'20-40', N'fiestas', N'Afnan 9PM.jpg', N'$20 - $40'),
    (N'Lattafa Yara', N'dulce', N'arabe', N'mujer', N'20-40', N'diario', N'Lattafa Yara.jpg', N'$20 - $40'),
    (N'Club de Nuit Woman (Armaf)', N'floral', N'arabe', N'mujer', N'20-40', N'diario', N'Club de Nuit Woman (Armaf).jpg', N'$20 - $40'),
    (N'Al Haramain Detour Noir', N'amaderado', N'arabe', N'hombre', N'20-40', N'citas', N'Al Haramain Detour Noir.jpg', N'$20 - $40'),
    (N'Rasasi La Yuqawam', N'intenso', N'arabe', N'hombre', N'40-70', N'especiales', N'Rasasi La Yuqawam.png', N'$40 - $70'),
    (N'Creed Aventus', N'citrico', N'nicho', N'hombre', N'100+', N'especiales', N'Creed Aventus.png', N'Más de $100'),
    (N'Maison Francis Kurkdjian Baccarat Rouge 540', N'dulce', N'nicho', N'unisex', N'100+', N'especiales', N'Maison Francis Kurkdjian Baccarat Rouge 540.jpg', N'Más de $100'),
    (N'Xerjoff Erba Pura', N'dulce', N'nicho', N'unisex', N'100+', N'fiestas', N'Xerjoff Erba Pura.jpg', N'Más de $100'),
    (N'Roja Parfums Elysium', N'fresco', N'nicho', N'hombre', N'100+', N'diario', N'Roja Parfums Elysium.jpg', N'Más de $100'),
    (N'Byredo Gypsy Water', N'fresco', N'nicho', N'unisex', N'100+', N'diario', N'Byredo Gypsy Water.jpg', N'Más de $100');

    PRINT 'Catálogo de perfumes cargado exitosamente. Total de perfumes: ' + CAST(@@ROWCOUNT AS NVARCHAR(10));
END
ELSE
BEGIN
    PRINT 'La tabla Perfumes ya contiene datos. No se realizará la carga inicial.';
    PRINT 'Total de perfumes existentes: ' + CAST(@count AS NVARCHAR(10));
END
GO

PRINT '=====================================================';
PRINT 'Script de carga inicial completado.';
PRINT '=====================================================';
