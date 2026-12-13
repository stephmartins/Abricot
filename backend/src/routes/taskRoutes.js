import { Router } from "express";
import { getTasks, getTask, createTask, updateTask, deleteTask } from "../controllers/taskController.js";
import commentRoutes from "./commentRoutes.js";

// mergeParams : donne accès au paramètre :id défini dans projectRoutes
const router = Router({ mergeParams: true });

/**
 * @openapi
 * /projects/{id}/tasks:
 *   get:
 *     summary: Lister les tâches du projet
 *     tags: [Tâches]
 *     parameters:
 *       - $ref: '#/components/parameters/ProjectId'
 *     responses:
 *       200:
 *         description: Liste des tâches du projet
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
 *                         tasks:
 *                           type: array
 *                           items: { $ref: '#/components/schemas/Task' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/ProjectNotFound' }
 */
router.get("/", getTasks);

/**
 * @openapi
 * /projects/{id}/tasks/{taskId}:
 *   get:
 *     summary: Récupérer une tâche du projet
 *     tags: [Tâches]
 *     parameters:
 *       - $ref: '#/components/parameters/ProjectId'
 *       - $ref: '#/components/parameters/TaskId'
 *     responses:
 *       200:
 *         description: Détail de la tâche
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
 *                         task: { $ref: '#/components/schemas/Task' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404:
 *         description: Projet ou tâche introuvable (PROJECT_NOT_FOUND ou TASK_NOT_FOUND)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.get("/:taskId", getTask);

// TODO (étudiant) : documenter ces routes (annotations @openapi, voir les autres fichiers de routes)
/**
 * @openapi
 * /projects/{id}/tasks:
 *   post:
 *     summary: Créer une tâche dans le projet
 *     tags: [Tâches]
 *     parameters:
 *         - $ref: '#/components/parameters/ProjectId'
 *     requestBody:
 *       required: true
 *       content:
 *           application/json:
 *            schema:
 *             type: object
 *             required: [title]
 *             properties:
 *               title: { type: string, minLength: 2, maxLength: 200, example: "Développer l'API REST" }
 *               description: { type: string, maxLength: 1000 }
 *               status: { type: string, enum: [TODO, IN_PROGRESS, DONE, CANCELLED], default: TODO }
 *               priority: { type: string, enum: [LOW, MEDIUM, HIGH, URGENT], default: MEDIUM }
 *               dueDate: { type: string, format: date-time }
 *               assigneeIds:
 *                 type: array
 *                 items: { type: string }
 *                 description: IDs des membres du projet (propriétaire inclus) à assigner
 *               commentContent:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 2000
 *                 description: Nouveau commentaire créé par l'utilisateur connecté
 *     responses:
 *       201:
 *         description: Tâche créée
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
 *                         task: { $ref: '#/components/schemas/Task' }
 *       400:
 *         description: Données invalides ou assignés non membres du projet (INVALID_ASSIGNEES)
 *         content:
 *           application/json:
 *             schema:
 *               oneOf:
 *                 - $ref: '#/components/schemas/ValidationError'
 *                 - $ref: '#/components/schemas/Error'
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/ProjectNotFound' }
 */
router.post("/", createTask);

/**
 * @openapi
 * /projects/{id}/tasks/{taskId}:
 *   put:
 *     summary: Modifier une tâche (mise à jour partielle)
 *     tags: [Tâches]
 *     parameters:
 *       - $ref: '#/components/parameters/ProjectId'
 *       - $ref: '#/components/parameters/TaskId'
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             description: Tous les champs sont optionnels
 *             properties:
 *               title: { type: string, minLength: 2, maxLength: 200 }
 *               description: { type: string, maxLength: 1000, nullable: true }
 *               status: { type: string, enum: [TODO, IN_PROGRESS, DONE, CANCELLED] }
 *               priority: { type: string, enum: [LOW, MEDIUM, HIGH, URGENT] }
 *               dueDate: { type: string, format: date-time, nullable: true }
 *               assigneeIds:
 *                 type: array
 *                 items: { type: string }
 *                 description: Si fourni, remplace la liste des assignations existantes
 *               commentContent:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 2000
 *                 description: Nouveau commentaire créé par l'utilisateur connecté
 *     responses:
 *       200:
 *         description: Tâche mise à jour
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
 *                         task: { $ref: '#/components/schemas/Task' }
 *       400:
 *         description: Données invalides ou assignés non membres du projet (INVALID_ASSIGNEES)
 *         content:
 *           application/json:
 *             schema:
 *               oneOf:
 *                 - $ref: '#/components/schemas/ValidationError'
 *                 - $ref: '#/components/schemas/Error'
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404:
 *         description: Tâche introuvable dans ce projet (TASK_NOT_FOUND)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.put("/:taskId", updateTask);

/**
 * @openapi
 * /projects/{id}/tasks/{taskId}:
 *   delete:
 *     summary: Supprimer une tâche (assignations et commentaires supprimés en cascade)
 *     tags: [Tâches]
 *     parameters:
 *       - $ref: '#/components/parameters/ProjectId'
 *       - $ref: '#/components/parameters/TaskId'
 *     responses:
 *       200:
 *         description: Tâche supprimée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Success' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404:
 *         description: Tâche introuvable dans ce projet (TASK_NOT_FOUND)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.delete("/:taskId", deleteTask);

router.use("/:taskId/comments", commentRoutes);

export default router;