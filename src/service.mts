import { compute } from '@prisma/composer-prisma-cloud';
import nodeBuild from '@prisma/composer/node';
import { dataContract, postgres } from '@prisma/composer-prisma-cloud/orm';
import type { Contract } from './prisma/contract.js';
import contractJson from './prisma/contract.json' with { type: 'json' };

const contract = dataContract<Contract>(contractJson);

export default compute({
  name: 'web',
  deps: { db: postgres(contract) },
  build: nodeBuild({
    module: import.meta.url,
    dir: '../dist',
    entry: './server.js',
    dependencies: 'external',
  }),
});
