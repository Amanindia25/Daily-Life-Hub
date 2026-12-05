import { createCrudController } from '../../lib/crud.js';
import { lendenService } from './lenden.service.js';

/** HTTP handlers for /api/khata. */
export const lendenController = {
  ...createCrudController(lendenService),

  addSettlement: async (req, res) =>
    res.status(201).json(await lendenService.addSettlement(req.user.id, req.params.id, req.body)),
};
