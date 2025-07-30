const fs = require('fs');
const path = require('path');

function checkFileExists() {
  const fileName = 'd79f7a85-58b0-4dca-8d17-3f279e582618.jpeg';
  const filePath = path.join(__dirname, 'uploads', 'resource', fileName);
  
  console.log('🔍 Checking file existence...');
  console.log('📁 File path:', filePath);
  
  if (fs.existsSync(filePath)) {
    console.log('✅ File exists!');
    const stats = fs.statSync(filePath);
    console.log('📊 File size:', stats.size, 'bytes');
    console.log('📅 Created:', stats.birthtime);
  } else {
    console.log('❌ File does not exist!');
  }
  
  // Check uploads directory structure
  const uploadsDir = path.join(__dirname, 'uploads');
  const resourceDir = path.join(uploadsDir, 'resource');
  
  console.log('\n📁 Checking directory structure...');
  console.log('📁 Uploads directory exists:', fs.existsSync(uploadsDir));
  console.log('📁 Resource directory exists:', fs.existsSync(resourceDir));
  
  if (fs.existsSync(resourceDir)) {
    const files = fs.readdirSync(resourceDir);
    console.log('📁 Files in resource directory:', files);
  }
}

checkFileExists(); 