import { appRoot } from '@prisma/composer';
import { dataContract, postgres } from '@prisma/composer-prisma-cloud/orm';
import service from './src/service.mjs';
import contractJson from './src/prisma/contract.json' with { type: 'json' };

const contract = dataContract(contractJson);

export default appRoot('asimpleblog-version-2', ({ provision }) => {
  const db = provision(
    postgres({ name: 'db', contract, config: './prisma.config.ts' }),
    { id: 'db' },
  );
  provision(service, { deps: { db } });
});
