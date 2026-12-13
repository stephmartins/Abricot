import prisma from "../lib/prisma.js";
import { sendSuccess, sendError, sendValidationError } from "../utils/response.js";
import { sortTasksByUrgency } from "../utils/sorting.js";
import { taskInclude } from "../utils/selects.js";
import { validateCreateTaskData, validateUpdateTaskData, validateCommentData } from "../utils/validation.js";

/*
 * Toutes les routes de ce contrôleur passent par authenticateToken puis
 * requireProjectAccess : req.user et req.projectAccess sont donc toujours définis
 * et l'utilisateur est membre du projet :id.
 *
 * Règles métier à respecter : voir le README (section "Droits d'accès").
 */


/** GET /projects/:id/tasks */
export const getTasks = async (req, res) => {
  const tasks = await prisma.task.findMany({
      where: { projectId: req.params.id },
      include: taskInclude, /*Récupération de : creator, project, assignees, comments*/
    });

  sendSuccess(res, "Tâches récupérées avec succès", { tasks: sortTasksByUrgency(tasks) }); /*Tri par ordre de priorité puis pas échéance*/
};

/** GET /projects/:id/tasks/:taskId */
export const getTask = async (req, res) => {
  const task = await prisma.task.findFirst({
    where: { id: req.params.taskId, projectId: req.params.id }, /*Filtre sur Id de la tâche et Id du projet*/
    include: taskInclude 
  });

  if (!task) {

    sendError(res, "Aucune tâche trouvée", "TASK_NOT_FOUND", 404);
    return; /*Code 404 avec task:null*/
  }

  sendSuccess(res, "Tâche récupérée avec succès", { task });
};

/**
 * POST /projects/:id/tasks
 *
 * TODO (étudiant) :
 * - valider le corps de la requête (voir validateCreateTaskData dans utils/validation.js) ;
 * - vérifier que les utilisateurs de assigneeIds sont membres du projet (propriétaire inclus),
 *   sinon répondre 400 INVALID_ASSIGNEES ;
 * - créer la tâche ET ses assignations de manière atomique ;
 * - répondre 201 avec { task } (créateur, projet, assignations et commentaires inclus).
 */
export const createTask = async (req, res) => {
  const {
    title,
    description,
    status,
    priority,
    dueDate,
    assigneeIds: requestedAssigneeIds,
    commentContent,
  } = req.body ?? {};

  /*Récupération des données de la tâche pour création*/
  const errors = validateCreateTaskData({
    title,
    description,
    status,
    priority,
    dueDate,
    assigneeIds: requestedAssigneeIds, 
  });
/*Gestion des erreurs de validation*/
  if (commentContent !== undefined) {
    errors.push(
      ...validateCommentData({ content: commentContent }).map((error) => ({
        ...error,
        field: "commentContent",
      }))
    );
  }

  if (errors.length > 0) {
    sendValidationError(res, "Données de création de tâche invalides", errors);
    return;
  }

  // Évite les doublons d'assignations.
  const assigneeIds = [...new Set(requestedAssigneeIds ?? [])];

  if (assigneeIds.length > 0) {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      select: {
        ownerId: true,
        members: {
          where: { userId: { in: assigneeIds } },
          select: { userId: true },
        },
      },
    });

    // Le middleware vérifie déjà l'existence du projet, mais celui-ci
    // pourrait avoir été supprimé entre-temps.
    if (!project) {
      sendError(res, "Projet non trouvé", "PROJECT_NOT_FOUND", 404);
      return;
    }

    /*vérifier que les utilisateurs sont membres du projet ou propriétaire - sinon erreur 400*/
    const projectMemberIds = new Set([
      project.ownerId,
      ...project.members.map((member) => member.userId),
    ]);

    if (assigneeIds.some((userId) => !projectMemberIds.has(userId))) {
      sendError(
        res,
        "Les utilisateurs assignés doivent être membres du projet",
        "INVALID_ASSIGNEES",
        400
      );
      return;
    }
  }

  /*Création de la tâche et de ses assignations en une seule opération atomique*/
  const task = await prisma.task.create({
    data: {
      title: title.trim(), /*Supprime les espaces avant et après le titre*/
      description: description?.trim() || null,
      ...(status !== undefined && { status }),
      ...(priority !== undefined && { priority }),
      dueDate: dueDate ? new Date(dueDate) : null,
      project: { connect: { id: req.params.id } },
      creator: { connect: { id: req.user.id } },
      assignees: {
        create: assigneeIds.map((userId) => ({
          user: { connect: { id: userId } },
        })),
      },
      ...(commentContent !== undefined && {
        comments: {
          create: {
            content: commentContent.trim(),
            author: { connect: { id: req.user.id } },
          },
        },
      }),  
    },
    include: taskInclude,
  });

  sendSuccess(res, "Tâche créée avec succès", { task }, 201); /*Code 201 avec la tâche créée (créateur, projet, assignations et commentaires inclus)*/
};

/**
 * PUT /projects/:id/tasks/:taskId  (mise à jour partielle)
 *
 * TODO (étudiant) :
 * - valider le corps de la requête (voir validateUpdateTaskData) ;
 * - répondre 404 TASK_NOT_FOUND si la tâche n'appartient pas au projet :id ;
 * - si assigneeIds est fourni, il remplace la liste des assignations existantes ;
 * - répondre 200 avec { task }.
 */
export const updateTask = async (req, res) => {
  const {
    title,
    description,
    status,
    priority,
    dueDate,
    assigneeIds: requestedAssigneeIds,
    commentContent,
  } = req.body ?? {};

  const errors = validateUpdateTaskData({
    title,
    description,
    status,
    priority,
    dueDate,
    assigneeIds: requestedAssigneeIds,
  });

  if (commentContent !== undefined) {
  errors.push(
    ...validateCommentData({ content: commentContent }).map((error) => ({
      ...error,
      field: "commentContent",
    }))
  );
}

  if (errors.length > 0) {
    sendValidationError(res, "Données de mise à jour de tâche invalides", errors);
    return;
  }

  const existingTask = await prisma.task.findFirst({
    where: {
      id: req.params.taskId,
      projectId: req.params.id,
    },
    select: { id: true },
  });
/*réponse 404 TASK_NOT_FOUND si la tâche n'appartient pas au projet :id*/
  if (!existingTask) {
    sendError(res, "Tâche non trouvée dans ce projet", "TASK_NOT_FOUND", 404);
    return;
  }

  const data = {};
  if (title !== undefined) data.title = title.trim();
  if (description !== undefined) data.description = description?.trim() || null;
  if (status !== undefined) data.status = status;
  if (priority !== undefined) data.priority = priority;
  if (dueDate !== undefined) {
    data.dueDate = dueDate === null ? null : new Date(dueDate);
  }

  if (requestedAssigneeIds !== undefined) {
    const assigneeIds = [...new Set(requestedAssigneeIds)];

    if (assigneeIds.length > 0) {
      const project = await prisma.project.findUnique({
        where: { id: req.params.id },
        select: {
          ownerId: true,
          members: {
            where: { userId: { in: assigneeIds } },
            select: { userId: true },
          },
        },
      });

      const projectMemberIds = new Set([
        project.ownerId,
        ...project.members.map((member) => member.userId),
      ]);

      if (assigneeIds.some((userId) => !projectMemberIds.has(userId))) {
        sendError(
          res,
          "Les utilisateurs assignés doivent être membres du projet",
          "INVALID_ASSIGNEES",
          400
        );
        return;
      }
    }
/*si assigneeIds est fourni, il remplace la liste des assignations existantes*/
    data.assignees = {
      deleteMany: {},
      create: assigneeIds.map((userId) => ({
        user: { connect: { id: userId } },
      })),
    };
  }

    if (commentContent !== undefined) {
    data.comments = {
      create: {
        content: commentContent.trim(),
        author: { connect: { id: req.user.id } },
      },
    };
  }

/*Mise à jour de la tâche et de ses assignations en une seule opération atomique*/
  const task = await prisma.task.update({
    where: { id: existingTask.id },
    data,
    include: taskInclude,
  });
/*Réponse 200 avec la tâche mise à jour (créateur, projet, assignations et commentaires inclus)*/
  sendSuccess(res, "Tâche mise à jour avec succès", { task });
};

/**
 * DELETE /projects/:id/tasks/:taskId
 *
 * TODO (étudiant) :
 * - répondre 404 TASK_NOT_FOUND si la tâche n'appartient pas au projet :id ;
 * - supprimer la tâche (assignations et commentaires sont supprimés en cascade).
 */
export const deleteTask = async (req, res) => {
  const result = await prisma.task.deleteMany({
    where: {
      id: req.params.taskId,
      projectId: req.params.id,
    },
  });

  /*réponse 404 TASK_NOT_FOUND si la tâche n'appartient pas au projet :id*/
  if (result.count === 0) {
    sendError(res, "Tâche non trouvée dans ce projet", "TASK_NOT_FOUND", 404);
    return;
  }
/*suppression de la tâche (assignations et commentaires supprimés en cascade)*/
  sendSuccess(res, "Tâche supprimée avec succès");
};