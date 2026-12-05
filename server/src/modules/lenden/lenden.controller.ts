import { createCrudController } from '../../lib/crud.js';
import type { CrudController, Handler } from '../../lib/crud.js';
import { currentUser } from '../../middleware/requireAuth.js';
import { lendenService } from './lenden.service.js';

/** HTTP handlers for /api/khata. */
export const lendenController: CrudController & { addSettlement: Handler } = {
  ...createCrudController(lendenService),

  addSettlement: async (req, res) =>
    res.status(201).json(await lendenService.addSettlement(currentUser(req).id, req.params.id, req.body)),
};
