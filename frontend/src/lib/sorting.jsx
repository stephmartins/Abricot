/* Ordre d'affichade des tâches, même règle que le back-end (utils/sorting.js) : priorité, puis échéance la plus proche*/
const PRIORITY_RANK = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

const dueDateValue = (task) =>
  task.dueDate ? new Date(task.dueDate).getTime() : Number.POSITIVE_INFINITY;

export const sortTasksByUrgency = (tasks) =>
  [...tasks].sort(
    (a, b) =>
      (PRIORITY_RANK[a.priority] ?? 99) - (PRIORITY_RANK[b.priority] ?? 99) ||
      dueDateValue(a) - dueDateValue(b)
  );