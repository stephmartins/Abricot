import prisma from "../lib/prisma.js";
import { publicUserSelect } from "../utils/selects.js";
import { validateCommentData } from "../utils/validation.js";
import { sendError, sendSuccess, sendValidationError } from "../utils/response.js";

/*
 * Routes protégées par authenticateToken + requireProjectAccess :
 * l'utilisateur est membre du projet :id.
 *
 * Règles métier à respecter :
 * - la tâche :taskId doit appartenir au projet :id (sinon 404 TASK_NOT_FOUND) ;
 * - le commentaire :commentId doit appartenir à la tâche :taskId (sinon 404 COMMENT_NOT_FOUND) ;
 * - tout membre du projet peut lire et ajouter des commentaires ;
 * - seul l'auteur peut modifier son commentaire ;
 * - l'auteur ou un administrateur du projet peut supprimer un commentaire.
 *
 * Validation du contenu : voir validateCommentData dans utils/validation.js.
 */

const commentInclude = {
  author: { select: publicUserSelect },
};

const findTaskInProject = (req) =>
  prisma.task.findFirst({
    where: {
      id: req.params.taskId,
      projectId: req.params.id,
    },
    select: { id: true },
  });

  const findCommentInTask = (req) =>
  prisma.comment.findFirst({
    where: {
      id: req.params.commentId,
      taskId: req.params.taskId,
    },
    include: commentInclude,
  });
/*Si la tâche n'appartient pas au projet :id : 404 TASK_NOT_FOUND)*/
  const sendTaskNotFound = (res) => {
  sendError(res, "Tâche non trouvée dans ce projet", "TASK_NOT_FOUND", 404);
};
/*le commentaire :commentId doit appartenir à la tâche :taskId (sinon 404 COMMENT_NOT_FOUND) ;*/
const sendCommentNotFound = (res) => {
  sendError(res, "Commentaire non trouvé dans cette tâche", "COMMENT_NOT_FOUND", 404);
};

/** GET /projects/:id/tasks/:taskId/comments — TODO (étudiant) : 200 { comments } (ordre chronologique) */
export const getComments = async (req, res) => {
  const task = await findTaskInProject(req);
  if (!task) {
    sendTaskNotFound(res);
    return;
  }

  const comments = await prisma.comment.findMany({
    where: { taskId: task.id }, /*taskId : vérifie les conditions d'accès : utilisateur authentifié et membre du projet :id.*/
    include: commentInclude,
    orderBy: { createdAt: "asc" },
 });

  sendSuccess(res, "Commentaires récupérés avec succès", { comments });
};   

/** GET /projects/:id/tasks/:taskId/comments/:commentId — TODO (étudiant) : 200 { comment } */
/*L'accès à la liste des commentaires avant d'en détailler un garantit déjà les droits d'accès*/
export const getComment = async (req, res) => {
  const task = await findTaskInProject(req);
  if (!task) {
    sendTaskNotFound(res);
    return;
  }

  const comment = await findCommentInTask(req);
  if (!comment) {
    sendCommentNotFound(res);
    return;
  }
  
  sendSuccess(res, "Commentaire récupéré avec succès", { comment });
};

/** POST /projects/:id/tasks/:taskId/comments — TODO (étudiant) : 201 { comment } */
/*L'accès à la liste des commentaires avant d'en créer un nouveau garantit déjà les droits d'accès*/
export const createComment = async (req, res) => {
  const task = await findTaskInProject(req);
  if (!task) {
    sendTaskNotFound(res);
    return;
  }

  const { content } = req.body ?? {};
  const errors = validateCommentData({ content });
 
  if (errors.length > 0) {
    sendValidationError(res, "Données de commentaire invalides", errors);
    return;
  } 
 const comment = await prisma.comment.create({
    data: {
      content: content.trim(),
      task: { connect: { id: task.id } },
      author: { connect: { id: req.user.id } },
    },
    include: commentInclude,
  });
  
  sendSuccess(res, "Commentaire créé avec succès", { comment }, 201);
};  

/** PUT /projects/:id/tasks/:taskId/comments/:commentId — TODO (étudiant) : 200 { comment } */
export const updateComment = async (req, res) => {
  const task = await findTaskInProject(req);
  if (!task) {
    sendTaskNotFound(res);
    return;
  }
const existingComment = await findCommentInTask(req);
  if (!existingComment) {
    sendCommentNotFound(res);
    return;
  }
  if (existingComment.authorId !== req.user.id) {
    sendError(res, "Seul l'auteur peut modifier ce commentaire", "FORBIDDEN", 403);
    return;
  } /*seul l'auteur peut modifier son commentaire*/

  const { content } = req.body ?? {};
  const errors = validateCommentData({ content });

  if (errors.length > 0) {
    sendValidationError(res, "Données de commentaire invalides", errors);
    return;
  }
 const comment = await prisma.comment.update({
    where: { id: existingComment.id },
    data: { content: content.trim() },
    include: commentInclude,
  });

  sendSuccess(res, "Commentaire mis à jour avec succès", { comment });
}; 


/** DELETE /projects/:id/tasks/:taskId/comments/:commentId — TODO (étudiant) : 200 */
export const deleteComment = async (req, res) => {
  const task = await findTaskInProject(req);
  if (!task) {
    sendTaskNotFound(res);
    return;
  }

  const comment = await findCommentInTask(req);
  if (!comment) {
    sendCommentNotFound(res);
    return;
  }
const isAuthor = comment.authorId === req.user.id;
  const isProjectAdmin = req.projectAccess.role === "ADMIN"; /*Le propriétaire du projet est considéré comme un administrateur du projet (voir utils/permissions)*/
/*l'auteur ou un administrateur du projet peut supprimer un commentaire*/
  if (!isAuthor && !isProjectAdmin) {
    sendError(
      res,
      "Seul l'auteur ou un administrateur peut supprimer ce commentaire",
      "FORBIDDEN",
      403
    );
    return;
  }
await prisma.comment.delete({
    where: { id: comment.id },
  });

  sendSuccess(res, "Commentaire supprimé avec succès");
};