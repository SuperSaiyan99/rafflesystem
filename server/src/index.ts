import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import path from 'path';
import fs from 'fs';

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3002;
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

// --- Config ---

// Load admin PIN from .env file manually
function loadEnvFile(): Record<string, string> {
    const envPath = path.join(__dirname, '..', '.env');
    try {
        if (!fs.existsSync(envPath)) return {};
        const lines = fs.readFileSync(envPath, 'utf-8').split('\n');
        const env: Record<string, string> = {};
        for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('#')) continue;
            const eqIdx = trimmed.indexOf('=');
            if (eqIdx === -1) continue;
            const key = trimmed.slice(0, eqIdx).trim();
            const value = trimmed.slice(eqIdx + 1).trim();
            env[key] = value;
        }
        return env;
    } catch {
        return {};
    }
}

const envVars = loadEnvFile();
const ADMIN_PIN = process.env.ADMIN_PIN || envVars['ADMIN_PIN'] || '1234';

// Whitelist of safe image extensions
const ALLOWED_IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp']);

// Ensure uploads directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// --- Helpers ---

// Helper to save base64 to file
const saveBase64ToFile = async (base64String: string, prefix: string): Promise<string> => {
    if (!base64String || !base64String.startsWith('data:image')) return base64String;

    try {
        const matches = base64String.match(/^data:image\/([A-Za-z-+/]+);base64,(.+)$/);
        if (!matches || matches.length !== 3) return base64String;

        const rawMime = matches[1].toLowerCase();
        const extension = rawMime.split('+')[0].split(';')[0];
        if (!ALLOWED_IMAGE_EXTENSIONS.has(extension)) {
            console.warn(`Rejected image with unsupported MIME type: image/${rawMime}`);
            return base64String;
        }

        const data = matches[2];
        const buffer = Buffer.from(data, 'base64');
        const filename = `${prefix}-${Date.now()}-${Math.random().toString(36).substring(7)}.${extension}`;
        const filepath = path.join(UPLOADS_DIR, filename);

        fs.writeFileSync(filepath, buffer);
        return `/uploads/${filename}`;
    } catch (error) {
        console.error('Error saving image:', error);
        return base64String;
    }
};

// Admin PIN middleware — guards destructive endpoints
const requireAdminPin = (req: Request, res: Response, next: NextFunction): void => {
    const pin = req.headers['x-admin-pin'];
    if (!pin || pin !== ADMIN_PIN) {
        res.status(401).json({ error: 'Unauthorized: Invalid or missing admin PIN' });
        return;
    }
    next();
};

// Seed default dynamic categories if empty
async function seedDefaultCategories() {
    try {
        const count = await prisma.category.count();
        if (count === 0) {
            console.log('Seeding default categories...');
            const defaultCats = [
                {
                    id: 'cat-major-alumni-draw',
                    name: 'Major Alumni Draw',
                    description: 'Standard homecoming prize. 1 win max per event.',
                    repeatType: 'ONCE_PER_EVENT',
                    skipBatchStep: false,
                    badgeColor: '#f59e0b',
                    icon: 'Trophy',
                    displayOrder: 1
                },
                {
                    id: 'cat-grand-special',
                    name: 'Grand Alumni Special',
                    description: 'High-tier grand prizes. Open to all attendees with direct spin.',
                    repeatType: 'UNLIMITED',
                    skipBatchStep: true,
                    badgeColor: '#a855f7',
                    icon: 'Star',
                    displayOrder: 2
                },
                {
                    id: 'cat-early-bird',
                    name: 'Early Bird Door Prize',
                    description: 'Door & attendance prizes. Re-enabled in Second Chance cycles.',
                    repeatType: 'ONCE_PER_CYCLE',
                    skipBatchStep: false,
                    badgeColor: '#3b82f6',
                    icon: 'Sparkles',
                    displayOrder: 3
                }
            ];
            for (const cat of defaultCats) {
                await prisma.category.create({ data: cat });
            }
        }
    } catch (e) {
        console.error('Category seeding error:', e);
    }
}

// --- Middleware ---
app.use(cors());
app.use('/uploads', express.static(UPLOADS_DIR));
app.use(express.json({ limit: '200mb' }));

// --- Health ---

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// --- State ---

app.get('/api/state', async (req, res) => {
    try {
        const participants = await prisma.participant.findMany();
        const prizes = await prisma.prize.findMany({
            include: { category: true }
        });
        const categories = await prisma.category.findMany({
            orderBy: { displayOrder: 'asc' }
        });
        const settings = await prisma.setting.findMany();
        const settingsMap = settings.reduce((acc, curr) => {
            acc[curr.key] = curr.value;
            return acc;
        }, {} as Record<string, string>);

        res.json({
            participants: participants.map(p => ({
                id: p.id,
                name: p.name,
                batch: p.batch,
                ticketNumber: p.ticketNumber || undefined,
                department: p.department || undefined,
                hasWon: p.hasWon
            })),
            prizes: prizes.map(p => ({
                id: p.id,
                name: p.name,
                categoryId: p.categoryId || undefined,
                categoryName: p.category ? p.category.name : p.categoryName,
                category: p.category ? {
                    id: p.category.id,
                    name: p.category.name,
                    description: p.category.description || undefined,
                    repeatType: p.category.repeatType,
                    skipBatchStep: p.category.skipBatchStep,
                    badgeColor: p.category.badgeColor,
                    icon: p.category.icon,
                    displayOrder: p.category.displayOrder
                } : undefined,
                image: p.image || undefined,
                isAwarded: p.isAwarded,
                winnerId: p.winnerId || undefined,
                winnerName: p.winnerName || undefined,
                winnerBatch: p.winnerBatch || undefined,
                cycle: p.cycle || 1
            })),
            categories: categories.map(c => ({
                id: c.id,
                name: c.name,
                description: c.description || undefined,
                repeatType: c.repeatType,
                skipBatchStep: c.skipBatchStep,
                badgeColor: c.badgeColor,
                icon: c.icon,
                displayOrder: c.displayOrder
            })),
            currentPrizeId: settingsMap['currentPrizeId'] || null,
            selectedBatch: settingsMap['selectedBatch'] || null,
            selectedWinnerId: settingsMap['selectedWinnerId'] || null,
            stage: settingsMap['stage'] || 'ADMIN',
            eventLogo: settingsMap['eventLogo'] || undefined,
            repeatMode: settingsMap['repeatMode'] || 'STRICT_ONE_WIN_TOTAL',
            currentCycle: parseInt(settingsMap['currentCycle'] || '1', 10)
        });
    } catch (error) {
        console.error('Error fetching state:', error);
        res.status(500).json({ error: 'Failed to fetch state' });
    }
});

// --- Categories ---

app.get('/api/categories', async (req, res) => {
    try {
        const categories = await prisma.category.findMany({
            orderBy: { displayOrder: 'asc' }
        });
        res.json(categories);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch categories' });
    }
});

app.post('/api/categories', async (req, res) => {
    try {
        const { id, name, description, repeatType, skipBatchStep, badgeColor, icon, displayOrder } = req.body;
        const category = await prisma.category.create({
            data: {
                id: id || undefined,
                name,
                description,
                repeatType: repeatType || 'ONCE_PER_EVENT',
                skipBatchStep: Boolean(skipBatchStep),
                badgeColor: badgeColor || '#f59e0b',
                icon: icon || 'Trophy',
                displayOrder: typeof displayOrder === 'number' ? displayOrder : 0
            }
        });
        res.json(category);
    } catch (error) {
        console.error('Create category error:', error);
        res.status(500).json({ error: 'Failed to create category' });
    }
});

app.put('/api/categories/:id', async (req, res) => {
    try {
        const { name, description, repeatType, skipBatchStep, badgeColor, icon, displayOrder } = req.body;
        const category = await prisma.category.update({
            where: { id: req.params.id },
            data: {
                name,
                description,
                repeatType,
                skipBatchStep: Boolean(skipBatchStep),
                badgeColor,
                icon,
                displayOrder
            }
        });
        res.json(category);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update category' });
    }
});

app.delete('/api/categories/:id', requireAdminPin, async (req, res) => {
    try {
        await prisma.category.delete({
            where: { id: req.params.id }
        });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete category' });
    }
});

// --- Participants ---

app.post('/api/participants', async (req, res) => {
    try {
        const { id, name, batch, ticketNumber, department } = req.body;
        const participant = await prisma.participant.create({
            data: { id, name, batch, ticketNumber, department, hasWon: false },
        });
        res.json(participant);
    } catch (error: any) {
        if (error?.code === 'P2002') {
            res.status(409).json({ error: 'A participant with this ID already exists' });
        } else {
            res.status(500).json({ error: 'Failed to create participant' });
        }
    }
});

app.post('/api/participants/bulk', async (req, res) => {
    try {
        const participants = req.body;
        if (!Array.isArray(participants)) {
            res.status(400).json({ error: 'Expected an array of participants' });
            return;
        }

        const created = await prisma.$transaction(
            participants.map((p: any) =>
                prisma.participant.upsert({
                    where: { id: p.id },
                    update: { name: p.name, batch: p.batch, ticketNumber: p.ticketNumber, department: p.department },
                    create: { id: p.id, name: p.name, batch: p.batch, ticketNumber: p.ticketNumber, department: p.department, hasWon: false }
                })
            )
        );
        res.json(created);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to bulk create participants' });
    }
});

// Delete requires admin PIN
app.delete('/api/participants/:id', requireAdminPin, async (req, res) => {
    try {
        await prisma.participant.delete({
            where: { id: req.params.id },
        });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete participant' });
    }
});

// --- Prizes ---

app.post('/api/prizes', async (req, res) => {
    try {
        const { id, name, categoryId, categoryName, image } = req.body;
        const imageUrl = await saveBase64ToFile(image, 'prize');
        const prize = await prisma.prize.create({
            data: {
                id,
                name,
                categoryId: categoryId || undefined,
                categoryName: categoryName || 'Major Prize',
                image: imageUrl,
                isAwarded: false,
                cycle: 1
            },
            include: { category: true }
        });
        res.json(prize);
    } catch (error) {
        console.error('Create prize error:', error);
        res.status(500).json({ error: 'Failed to create prize' });
    }
});

app.post('/api/prizes/bulk', async (req, res) => {
    try {
        const prizes = req.body;
        if (!Array.isArray(prizes)) {
            res.status(400).json({ error: 'Expected an array of prizes' });
            return;
        }

        const prizesWithFiles = await Promise.all(prizes.map(async p => ({
            id: p.id,
            name: p.name,
            categoryId: p.categoryId || undefined,
            categoryName: p.categoryName || 'Major Prize',
            image: await saveBase64ToFile(p.image, 'prize'),
            isAwarded: false,
            cycle: 1
        })));

        const created = await prisma.prize.createMany({ data: prizesWithFiles });
        res.json(created);
    } catch (error) {
        console.error('Bulk prizes error:', error);
        res.status(500).json({ error: 'Failed to bulk create prizes' });
    }
});

app.put('/api/prizes/:id', async (req, res) => {
    try {
        const { name, categoryId, categoryName, image, isAwarded, winnerId, winnerName, winnerBatch, cycle } = req.body;
        const imageUrl = await saveBase64ToFile(image, 'prize');
        const prize = await prisma.prize.update({
            where: { id: req.params.id },
            data: {
                name,
                categoryId: categoryId || undefined,
                categoryName: categoryName || 'Major Prize',
                image: imageUrl,
                isAwarded,
                winnerId,
                winnerName,
                winnerBatch,
                cycle: cycle || 1
            },
            include: { category: true }
        });
        res.json(prize);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update prize' });
    }
});

// Delete requires admin PIN
app.delete('/api/prizes/:id', requireAdminPin, async (req, res) => {
    try {
        await prisma.prize.delete({
            where: { id: req.params.id },
        });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete prize' });
    }
});

// --- Settings/State ---

app.post('/api/settings', async (req, res) => {
    try {
        const { key, value } = req.body;
        const valStr = value === null ? '' : String(value);
        let finalValue = valStr;

        if (key === 'eventLogo' && valStr.startsWith('data:image')) {
            finalValue = await saveBase64ToFile(valStr, 'logo');
        }

        const setting = await prisma.setting.upsert({
            where: { key },
            update: { value: finalValue },
            create: { key, value: finalValue },
        });
        res.json(setting);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update setting' });
    }
});

// --- Winner Flow ---

app.post('/api/winner', async (req, res) => {
    try {
        const { winnerId, prizeId, cycle } = req.body;

        if (!winnerId || !prizeId) {
            res.status(400).json({ error: 'winnerId and prizeId are required' });
            return;
        }

        const participant = await prisma.participant.findUnique({ where: { id: winnerId } });
        const prize = await prisma.prize.findUnique({ where: { id: prizeId } });

        if (!participant || !prize) {
            res.status(404).json({ error: 'Participant or Prize not found' });
            return;
        }

        if (prize.isAwarded) {
            res.status(409).json({ error: 'Prize has already been awarded to another winner' });
            return;
        }

        let currentCycle = cycle;
        if (!currentCycle) {
            const cycleSetting = await prisma.setting.findUnique({ where: { key: 'currentCycle' } });
            currentCycle = cycleSetting ? parseInt(cycleSetting.value, 10) : 1;
        }

        await prisma.$transaction([
            prisma.participant.update({
                where: { id: winnerId },
                data: { hasWon: true }
            }),
            prisma.prize.update({
                where: { id: prizeId },
                data: {
                    isAwarded: true,
                    winnerId: winnerId,
                    winnerName: participant.name,
                    winnerBatch: participant.batch,
                    cycle: currentCycle
                }
            }),
            prisma.setting.upsert({
                where: { key: 'selectedWinnerId' },
                update: { value: winnerId },
                create: { key: 'selectedWinnerId', value: winnerId }
            }),
            prisma.setting.upsert({
                where: { key: 'stage' },
                update: { value: 'WINNER' },
                create: { key: 'stage', value: 'WINNER' }
            })
        ]);

        res.json({ success: true });
    } catch (error) {
        console.error('Process winner error:', error);
        res.status(500).json({ error: 'Failed to process winner' });
    }
});

// --- Reset ---

app.post('/api/reset-round', requireAdminPin, async (req, res) => {
    try {
        await prisma.$transaction([
            prisma.setting.upsert({ where: { key: 'stage' }, update: { value: 'STANDBY' }, create: { key: 'stage', value: 'STANDBY' } }),
            prisma.setting.upsert({ where: { key: 'currentPrizeId' }, update: { value: '' }, create: { key: 'currentPrizeId', value: '' } }),
            prisma.setting.upsert({ where: { key: 'selectedBatch' }, update: { value: '' }, create: { key: 'selectedBatch', value: '' } }),
            prisma.setting.upsert({ where: { key: 'selectedWinnerId' }, update: { value: '' }, create: { key: 'selectedWinnerId', value: '' } }),
        ]);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: 'Failed to reset round' });
    }
});

app.post('/api/reset-data', requireAdminPin, async (req, res) => {
    try {
        await prisma.$transaction([
            prisma.participant.deleteMany(),
            prisma.prize.deleteMany(),
            prisma.category.deleteMany(),
            prisma.setting.deleteMany(),
            prisma.setting.create({ data: { key: 'stage', value: 'ADMIN' } }),
            prisma.setting.create({ data: { key: 'repeatMode', value: 'STRICT_ONE_WIN_TOTAL' } }),
            prisma.setting.create({ data: { key: 'currentCycle', value: '1' } }),
        ]);
        // Re-seed default categories
        await seedDefaultCategories();
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: 'Failed to reset data' });
    }
});

app.listen(PORT, async () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Admin PIN loaded: ${ADMIN_PIN === '1234' ? '1234 (default — change in server/.env)' : '(custom)'}`);
    await seedDefaultCategories();
});
