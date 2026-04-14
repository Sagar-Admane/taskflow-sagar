import express from "express";
import prisma from "../../lib/prisma";
import { authMiddleware } from "../../middleware/auth";
import type { AuthRequest } from "../../middleware/auth";
import type { STATUS, PRIORITY } from "@prisma/client";
const projectRouter = express.Router();

projectRouter.use(express.json());
projectRouter.use(authMiddleware);

// GET /projects - List projects the current user owns or has tasks in
projectRouter.get("/", async (req: AuthRequest, res) => {
    try {
        const userId = req.user!.user_id;
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        const offset = (page - 1) * limit;

        const [projects, totalCount] = await Promise.all([
            prisma.project.findMany({
                where: {
                    OR: [
                        { owner_id: userId },
                        {
                            tasks: {
                                some: {
                                    assignee_id: userId
                                }
                            }
                        }
                    ]
                },
                include: {
                    owner: {
                        select: { id: true, name: true, email: true }
                    }
                },
                orderBy: { created_at: 'desc' },
                skip: offset,
                take: limit
            }),
            prisma.project.count({
                where: {
                    OR: [
                        { owner_id: userId },
                        {
                            tasks: {
                                some: {
                                    assignee_id: userId
                                }
                            }
                        }
                    ]
                }
            })
        ]);

        res.json({
            projects,
            pagination: {
                page,
                limit,
                total: totalCount,
                pages: Math.ceil(totalCount / limit)
            }
        });
    } catch (error) {
        console.error("Get projects error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// POST /projects - Create a project (owner = current user)
projectRouter.post("/", async (req: AuthRequest, res) => {
    try {
        const { name, description } = req.body;
        const userId = req.user!.user_id;

        if (!name) {
            return res.status(400).json({
                error: "validation failed",
                fields: { name: "is required" }
            });
        }

        const project = await prisma.project.create({
            data: {
                name,
                description,
                owner_id: userId
            },
            include: {
                owner: {
                    select: { id: true, name: true, email: true }
                }
            }
        });

        res.status(201).json(project);
    } catch (error) {
        console.error("Create project error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// GET /projects/:id - Get project details + its tasks
projectRouter.get("/:id", async (req: AuthRequest, res) => {
    try {
        const { id }: { id: string } = req.params as { id: string };
        const userId = req.user!.user_id;

        const project = await prisma.project.findFirst({
            where: {
                id,
                OR: [
                    { owner_id: userId },
                    {
                        tasks: {
                            some: {
                                assignee_id: userId
                            }
                        }
                    }
                ]
            },
            include: {
                owner: {
                    select: { id: true, name: true, email: true }
                },
                tasks: {
                    include: {
                        assignee: {
                            select: { id: true, name: true, email: true }
                        }
                    },
                    orderBy: { created_at: 'desc' }
                }
            }
        });

        if (!project) {
            return res.status(404).json({ error: "not found" });
        }

        res.json(project);
    } catch (error) {
        console.error("Get project error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// PATCH /projects/:id - Update name/description (owner only)
projectRouter.patch("/:id", async (req: AuthRequest, res) => {
    try {
        const { id }: { id: string } = req.params as { id: string };
        const { name, description } = req.body;
        const userId = req.user!.user_id;

        const project = await prisma.project.findFirst({
            where: { id, owner_id: userId }
        });

        if (!project) {
            return res.status(404).json({ error: "not found" });
        }

        const updatedProject = await prisma.project.update({
            where: { id },
            data: {
                ...(name !== undefined && { name }),
                ...(description !== undefined && { description })
            },
            include: {
                owner: {
                    select: { id: true, name: true, email: true }
                }
            }
        });

        res.json(updatedProject);
    } catch (error) {
        console.error("Update project error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// DELETE /projects/:id - Delete project and all its tasks (owner only)
projectRouter.delete("/:id", async (req: AuthRequest, res) => {
    try {
        const { id }: { id: string } = req.params as { id: string };
        const userId = req.user!.user_id;

        const project = await prisma.project.findFirst({
            where: { id, owner_id: userId }
        });

        if (!project) {
            return res.status(404).json({ error: "not found" });
        }

        await prisma.project.delete({
            where: { id }
        });

        res.status(204).send();
    } catch (error) {
        console.error("Delete project error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// GET /projects/:id/tasks - List tasks — support ?status= and ?assignee= filters
projectRouter.get("/:id/tasks", async (req: AuthRequest, res) => {
    try {
        const { id }: { id: string } = req.params as { id: string };
        const { status, assignee } = req.query;
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        const offset = (page - 1) * limit;
        const userId = req.user!.user_id;

        // Check if user has access to this project
        const project = await prisma.project.findFirst({
            where: {
                id,
                OR: [
                    { owner_id: userId },
                    {
                        tasks: {
                            some: {
                                assignee_id: userId
                            }
                        }
                    }
                ]
            }
        });

        if (!project) {
            return res.status(404).json({ error: "not found" });
        }

        const [tasks, totalCount] = await Promise.all([
            prisma.task.findMany({
                where: {
                    project_id: id,
                    ...(status && { status: status as STATUS }),
                    ...(assignee && { assignee_id: assignee as string })
                },
                include: {
                    assignee: {
                        select: { id: true, name: true, email: true }
                    }
                },
                orderBy: { created_at: 'desc' },
                skip: offset,
                take: limit
            }),
            prisma.task.count({
                where: {
                    project_id: id,
                    ...(status && { status: status as STATUS }),
                    ...(assignee && { assignee_id: assignee as string })
                }
            })
        ]);

        res.json({
            tasks,
            pagination: {
                page,
                limit,
                total: totalCount,
                pages: Math.ceil(totalCount / limit)
            }
        });
    } catch (error) {
        console.error("Get project tasks error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// POST /projects/:id/tasks - Create a task
projectRouter.post("/:id/tasks", async (req: AuthRequest, res) => {
    try {
        const { id }: { id: string } = req.params as { id: string };
        const { title, description, status, priority, assignee_id, due_date } = req.body;
        const userId = req.user!.user_id;

        // Check if user has access to this project
        const project = await prisma.project.findFirst({
            where: {
                id,
                OR: [
                    { owner_id: userId },
                    {
                        tasks: {
                            some: {
                                assignee_id: userId
                            }
                        }
                    }
                ]
            }
        });

        if (!project) {
            return res.status(404).json({ error: "not found" });
        }

        if (!title) {
            return res.status(400).json({
                error: "validation failed",
                fields: { title: "is required" }
            });
        }

        const task = await prisma.task.create({
            data: {
                title,
                description,
                status: (status as STATUS) || "TODO",
                priority: (priority as PRIORITY) || "MEDIUM",
                project_id: id,
                assignee_id: assignee_id || userId,
                due_date: due_date ? new Date(due_date) : null
            },
            include: {
                assignee: {
                    select: { id: true, name: true, email: true }
                }
            }
        });

        res.status(201).json(task);
    } catch (error) {
        console.error("Create task error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// GET /projects/:id/stats - Task counts by status and by assignee
projectRouter.get("/:id/stats", async (req: AuthRequest, res) => {
    try {
        const { id }: { id: string } = req.params as { id: string };
        const userId = req.user!.user_id;

        // Check if user has access to this project
        const project = await prisma.project.findFirst({
            where: {
                id,
                OR: [
                    { owner_id: userId },
                    {
                        tasks: {
                            some: {
                                assignee_id: userId
                            }
                        }
                    }
                ]
            }
        });

        if (!project) {
            return res.status(404).json({ error: "not found" });
        }

        const [statusStats, assigneeRaw] = await Promise.all([
            // ✅ Task counts by status (no change)
            prisma.task.groupBy({
                by: ['status'],
                where: { project_id: id },
                _count: { status: true }
            }),

            // ✅ ONLY groupBy (no include)
            prisma.task.groupBy({
                by: ['assignee_id'],
                where: { project_id: id },
                _count: { assignee_id: true }
            })
        ]);

        // 👉 Fetch users separately
        const userIds = assigneeRaw
            .map(a => a.assignee_id)
            .filter((id) : id is string => id !==null);

        const users = await prisma.user.findMany({
            where: {
                id: { in: userIds }
            },
            select: {
                id: true,
                name: true,
                email: true
            }
        });

        // 👉 Merge and keep SAME variable name
        const assigneeStats = assigneeRaw.map(stat => ({
            ...stat,
            assignee: users.find(u => u.id === stat.assignee_id) || null
        }));

        // Format status stats
        const statusCounts = {
            TODO: 0,
            IN_PROGRESS: 0,
            DONE: 0
        };

        statusStats.forEach(stat => {
            statusCounts[stat.status] = stat._count.status;
        });

        // Format assignee stats
        const assigneeCounts = assigneeStats.map(stat => ({
            assignee: stat.assignee,
            count: stat._count.assignee_id
        }));

        res.json({
            status: statusCounts,
            assignees: assigneeCounts
        });
    } catch (error) {
        console.error("Get project stats error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

export { projectRouter };