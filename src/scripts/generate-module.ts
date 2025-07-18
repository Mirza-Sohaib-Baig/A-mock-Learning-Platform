import { mkdirSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';

const moduleName = process.argv[2];

if (!moduleName) {
  console.error('Please provide a module name (e.g. `npx ts-node src/scripts/generate-module.ts product`)');
  process.exit(1);
}

// Final path: src/modules/module-name/
const basePath = join(__dirname, '..', 'modules', moduleName.toLowerCase());
const folders = ['controllers', 'services', 'entities', 'dto'];

if (existsSync(basePath)) {
  console.error('Module already exists');
  process.exit(1);
}

folders.forEach(folder => mkdirSync(join(basePath, folder), { recursive: true }));

const className = toPascalCase(moduleName); // e.g., product-item → ProductItem
const fileName = moduleName.toLowerCase();

// DTOs
writeFileSync(join(basePath, 'dto', `create-${fileName}.dto.ts`), `export class Create${className}Dto {
  name: string;
}
`);

writeFileSync(join(basePath, 'dto', `update-${fileName}.dto.ts`), `export class Update${className}Dto {
  name?: string;
}
`);

// Entity
writeFileSync(join(basePath, 'entities', `${fileName}.entity.ts`), `export class ${className} {
  id: number;
  name: string;
}
`);

// Service
writeFileSync(join(basePath, 'services', `${fileName}.service.ts`), `import { Injectable } from '@nestjs/common';
import { Create${className}Dto } from '../dto/create-${fileName}.dto';
import { Update${className}Dto } from '../dto/update-${fileName}.dto';

@Injectable()
export class ${className}Service {
  private data: any[] = [];

  create(dto: Create${className}Dto) {
    const item = { id: Date.now(), ...dto };
    this.data.push(item);
    return item;
  }

  findAll() {
    return this.data;
  }

  findOne(id: number) {
    return this.data.find(item => item.id === id);
  }

  update(id: number, dto: Update${className}Dto) {
    const item = this.findOne(id);
    if (!item) return null;
    Object.assign(item, dto);
    return item;
  }

  remove(id: number) {
    const index = this.data.findIndex(item => item.id === id);
    if (index === -1) return null;
    return this.data.splice(index, 1);
  }
}
`);

// Controller
writeFileSync(join(basePath, 'controllers', `${fileName}.controller.ts`), `import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { ${className}Service } from '../services/${fileName}.service';
import { Create${className}Dto } from '../dto/create-${fileName}.dto';
import { Update${className}Dto } from '../dto/update-${fileName}.dto';

@Controller('${fileName}')
export class ${className}Controller {
  constructor(private readonly service: ${className}Service) {}

  @Post()
  create(@Body() dto: Create${className}Dto) {
    return this.service.create(dto);
  }

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: Update${className}Dto) {
    return this.service.update(+id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(+id);
  }
}
`);

// Module
writeFileSync(join(basePath, `${fileName}.module.ts`), `import { Module } from '@nestjs/common';
import { ${className}Service } from './services/${fileName}.service';
import { ${className}Controller } from './controllers/${fileName}.controller';

@Module({
  controllers: [${className}Controller],
  providers: [${className}Service],
})
export class ${className}Module {}
`);

console.log(`${className} module with CRUD generated in src/modules/${fileName}`);

function toPascalCase(str: string): string {
  return str
    .split(/[-_]/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
}
