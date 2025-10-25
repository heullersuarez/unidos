#!/usr/bin/env node

const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const assetsDir = path.join(__dirname, '../assets/images');
const logoPath = path.join(assetsDir, 'logo.png');

// Configuração dos ícones
const icons = [
  { name: 'icon.png', size: 1024 },
  { name: 'splash-icon.png', size: 512 },
  { name: 'favicon.png', size: 192 },
  { name: 'adaptive-icon.png', size: 108 },
];

async function generateIcons() {
  try {
    // Verificar se o logo existe
    if (!fs.existsSync(logoPath)) {
      console.error(`❌ Logo não encontrado em: ${logoPath}`);
      process.exit(1);
    }

    console.log('🎨 Gerando ícones a partir do logo.png...\n');

    for (const icon of icons) {
      const outputPath = path.join(assetsDir, icon.name);
      console.log(`📦 Gerando ${icon.name} (${icon.size}x${icon.size})...`);
      
      await sharp(logoPath)
        .resize(icon.size, icon.size, {
          fit: 'contain',
          background: { r: 255, g: 255, b: 255, alpha: 0.0 }
        })
        .png()
        .toFile(outputPath);
      
      console.log(`✅ ${icon.name} criado com sucesso!\n`);
    }

    console.log('🎉 Todos os ícones foram gerados com sucesso!');
  } catch (error) {
    console.error('❌ Erro ao gerar ícones:', error);
    process.exit(1);
  }
}

generateIcons();
