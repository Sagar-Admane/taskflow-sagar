import express from "express";
import prisma from "../../lib/prisma";
import { authMiddleware } from "../../middleware/auth";
import type { AuthRequest } from "../../middleware/auth";
import type { STATUS, PRIORITY } from "@prisma/client";
const taskRouter = express.Router();

taskRouter.use(express.json());
taskRouter.use(authMiddleware);

// PATCH /tasks/:id - Update title, description, status, priority, assignee, due_date
taskRouter.patch("/:id", async (req: AuthRequest, res) => {
  try {
    const { id } : { id: string } = req.params as { id: string };
    const { title, description, status, priority, assignee_id, due_date } = req.body;
    const userId = req.user!.user_id;

    // Find the task and check permissions
    const task = await prisma.task.findFirst({
      where: { id },
      include: {
        project: {
          select: { owner_id: true }
        }
      }
    });

    if (!task) {
      return res.status(404).json({ error: "not found" });
    }

    // Check if user is project owner or task assignee
    if (task.project.owner_id !== userId && task.assignee_id !== userId) {
      return res.status(403).json({ error: "forbidden" });
    }

    const updateData: {
      title?: string;
      description?: string;
      status?: STATUS;
      priority?: PRIORITY;
      assignee_id?: string | null;
      due_date?: Date | null;
    } = {};
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (status !== undefined) updateData.status = status as STATUS;
    if (priority !== undefined) updateData.priority = priority as PRIORITY;
    if (assignee_id !== undefined) updateData.assignee_id = assignee_id;
    if (due_date !== undefined) updateData.due_date = due_date ? new Date(due_date) : null;

    const updatedTask = await prisma.task.update({
      where: { id },
      data: updateData,
      include: {
        assignee: {
          select: { id: true, name: true, email: true }
        },
        project: {
          select: { id: true, name: true }
        }
      }
    });

    res.json(updatedTask);
  } catch (error) {
    console.error("Update task error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /tasks/:id - Delete task (project owner or task creator only)
taskRouter.delete("/:id", async (req: AuthRequest, res) => {
  try {
    const { id } : { id: string } = req.params as { id: string };
    const userId = req.user!.user_id;

    // Find the task and check permissions
    const task = await prisma.task.findFirst({
      where: { id },
      include: {
        project: {
          select: { owner_id: true }
        }
      }
    });

    if (!task) {
      return res.status(404).json({ error: "not found" });
    }

    // Check if user is project owner or task assignee
    if (task.project.owner_id !== userId && task.assignee_id !== userId) {
      return res.status(403).json({ error: "forbidden" });
    }

    await prisma.task.delete({
      where: { id }
    });

    res.status(204).send();
  } catch (error) {
    console.error("Delete task error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export { taskRouter };