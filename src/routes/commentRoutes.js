import { Router } from "express";
import {
  getComments,
  getComment,
  createComment,
  updateComment,
  deleteComment,
} from "../controllers/commentController.js";

// mergeParams : donne accès aux paramètres :id et :taskId des routeurs parents
const router = Router({ mergeParams: true });

// TODO (étudiant) : documenter ces routes (annotations @openapi, voir les autres fichiers de routes)
/**
 * @openapi
 * /projects/{id}/tasks/{taskId}/comments:
 *   get:
 *     summary: Lister les commentaires d'une tâche (ordre chronologique)
 *     tags: [Commentaires]
 *     parameters:
 *       - $ref: '#/components/parameters/ProjectId'
 *       - $ref: '#/components/parameters/TaskId'
 *     responses:
 *       200:
 *         description: Liste des commentaires de la tâche, du plus ancien au plus récent
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/Success'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         comments:
 *                           type: array
 *                           items: { $ref: '#/components/schemas/Comment' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404:
 *         description: Projet ou tâche introuvable dans ce projet (PROJECT_NOT_FOUND ou TASK_NOT_FOUND)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.get("/", getComments);

/**
 * @openapi
 * /projects/{id}/tasks/{taskId}/comments:
 *   post:
 *     summary: Ajouter un commentaire à une tâche
 *     tags: [Commentaires]
 *     parameters:
 *       - $ref: '#/components/parameters/ProjectId'
 *       - $ref: '#/components/parameters/TaskId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [content]
 *             properties:
 *               content: { type: string, example: "Pensez à vérifier les droits d'accès." }
 *     responses:
 *       201:
 *         description: Commentaire créé
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/Success'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         comment: { $ref: '#/components/schemas/Comment' }
 *       400: { $ref: '#/components/responses/ValidationFailed' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404:
 *         description: Projet ou tâche introuvable dans ce projet (PROJECT_NOT_FOUND ou TASK_NOT_FOUND)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.post("/", createComment);

/**
 * @openapi
 * /projects/{id}/tasks/{taskId}/comments/{commentId}:
 *   get:
 *     summary: Récupérer un commentaire
 *     tags: [Commentaires]
 *     parameters:
 *       - $ref: '#/components/parameters/ProjectId'
 *       - $ref: '#/components/parameters/TaskId'
 *       - $ref: '#/components/parameters/CommentId'
 *     responses:
 *       200:
 *         description: Détail du commentaire
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/Success'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         comment: { $ref: '#/components/schemas/Comment' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404:
 *         description: Projet, tâche ou commentaire introuvable (PROJECT_NOT_FOUND, TASK_NOT_FOUND ou COMMENT_NOT_FOUND)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.get("/:commentId", getComment);

/**
 * @openapi
 * /projects/{id}/tasks/{taskId}/comments/{commentId}:
 *   put:
 *     summary: Modifier un commentaire (réservé à son auteur)
 *     tags: [Commentaires]
 *     parameters:
 *       - $ref: '#/components/parameters/ProjectId'
 *       - $ref: '#/components/parameters/TaskId'
 *       - $ref: '#/components/parameters/CommentId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [content]
 *             properties:
 *               content: { type: string, example: "Commentaire mis à jour." }
 *     responses:
 *       200:
 *         description: Commentaire mis à jour
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/Success'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         comment: { $ref: '#/components/schemas/Comment' }
 *       400: { $ref: '#/components/responses/ValidationFailed' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403:
 *         description: L'utilisateur n'est pas membre du projet ou n'est pas l'auteur du commentaire (FORBIDDEN)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       404:
 *         description: Projet, tâche ou commentaire introuvable (PROJECT_NOT_FOUND, TASK_NOT_FOUND ou COMMENT_NOT_FOUND)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.put("/:commentId", updateComment);

/**
 * @openapi
 * /projects/{id}/tasks/{taskId}/comments/{commentId}:
 *   delete:
 *     summary: Supprimer un commentaire (auteur ou administrateur du projet)
 *     tags: [Commentaires]
 *     parameters:
 *       - $ref: '#/components/parameters/ProjectId'
 *       - $ref: '#/components/parameters/TaskId'
 *       - $ref: '#/components/parameters/CommentId'
 *     responses:
 *       200:
 *         description: Commentaire supprimé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Success' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403:
 *         description: L'utilisateur n'est ni membre du projet, ni l'auteur du commentaire, ni administrateur du projet (FORBIDDEN)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       404:
 *         description: Projet, tâche ou commentaire introuvable (PROJECT_NOT_FOUND, TASK_NOT_FOUND ou COMMENT_NOT_FOUND)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.delete("/:commentId", deleteComment);

export default router;
