import express, { Request, Response } from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import path from 'path';
import fs from 'fs';


const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3002;
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

// Ensure uploads directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Helper to save base64 to file (Reverted to standard FS to fix crash)
const saveBase64ToFile = async (base64String: string, prefix: string): Promise<string> => {
    if (!base64String || !base64String.startsWith('data:image')) return base64String;

    try {
        const matches = base64String.match(/^data:image\/([A-Za-z-+/]+);base64,(.+)$/);
        if (!matches || matches.length !== 3) return base64String;

        const extension = matches[1];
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

app.use(cors()); // Allow all cors for local dev
app.use('/uploads', express.static(UPLOADS_DIR));
app.use(express.json({ limit: '200mb' })); // Increased limit for large bulk payloads with images

// --- Data Models (mirroring Typescript interfaces) ---

/**
 * GET /api/health
 * Health check endpoint
 */
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

/**
 * GET /api/state
 * Fetches the entire global state to hydrate the frontend
 */
app.get('/api/state', async (req, res) => {
    try {
        const participants = await prisma.participant.findMany();
        const prizes = await prisma.prize.findMany();

        // Fetch settings
        const settings = await prisma.setting.findMany();
        const settingsMap = settings.reduce((acc, curr) => {
            acc[curr.key] = curr.value;
            return acc;
        }, {} as Record<string, string>);

        res.json({
            participants: participants.map(p => ({
                ...p,
                hasWon: p.hasWon
            })),
            prizes: prizes.map(p => ({
                ...p,
                isAwarded: p.isAwarded
            })),
            currentPrizeId: settingsMap['currentPrizeId'] || null,
            selectedBatch: settingsMap['selectedBatch'] || null,
            selectedWinnerId: settingsMap['selectedWinnerId'] || null,
            stage: settingsMap['stage'] || 'ADMIN',
            eventLogo: settingsMap['eventLogo'] || undefined,
        });
    } catch (error) {
        console.error('Error fetching state:', error);
        res.status(500).json({ error: 'Failed to fetch state' });
    }
});

// --- Participants ---

app.post('/api/participants', async (req, res) => {
    try {
        const { id, name, batch, hasWon } = req.body;
        const participant = await prisma.participant.create({
            data: { id, name, batch, hasWon },
        });
        res.json(participant);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create participant' });
    }
});

app.post('/api/participants/bulk', async (req, res) => {
    try {
        const participants = req.body; // Expecting array
        // Filter out duplicates based on ID or Name/Batch if needed? 
        // For now, let's assume the frontend sends unique IDs or we just upsert.
        // Prisma createMany is efficient.

        // Safety check
        if (!Array.isArray(participants)) {
            res.status(400).json({ error: 'Expected an array of participants' });
            return;
        }

        const created = await prisma.$transaction(
            participants.map((p: any) =>
                prisma.participant.upsert({
                    where: { id: p.id },
                    update: { name: p.name, batch: p.batch, hasWon: p.hasWon },
                    create: { id: p.id, name: p.name, batch: p.batch, hasWon: p.hasWon }
                })
            )
        );
        res.json(created);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to bulk create participants' });
    }
});

app.delete('/api/participants/:id', async (req, res) => {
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
        const { id, name, category, image, isAwarded } = req.body;
        const imageUrl = await saveBase64ToFile(image, 'prize');
        const prize = await prisma.prize.create({
            data: { id, name, category, image: imageUrl, isAwarded },
        });
        res.json(prize);
    } catch (error) {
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
            ...p,
            image: await saveBase64ToFile(p.image, 'prize')
        })));

        const created = await prisma.prize.createMany({ data: prizesWithFiles });
        res.json(created);
    } catch (error) {
        res.status(500).json({ error: 'Failed to bulk create prizes' });
    }
});

app.put('/api/prizes/:id', async (req, res) => {
    try {
        const { name, category, image, isAwarded, winnerName, winnerBatch } = req.body;
        const imageUrl = await saveBase64ToFile(image, 'prize');
        const prize = await prisma.prize.update({
            where: { id: req.params.id },
            data: { name, category, image: imageUrl, isAwarded, winnerName, winnerBatch },
        });
        res.json(prize);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update prize' });
    }
});

app.delete('/api/prizes/:id', async (req, res) => {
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
        // value could be null, ensure we handle it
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

// --- Migration ---

app.post('/api/migrate-images', async (req, res) => {
    try {
        console.log('Starting image migration...');
        const prizes = await prisma.prize.findMany({
            where: {
                image: { startsWith: 'data:image' }
            }
        });

        let prizeCount = 0;
        for (const prize of prizes) {
            if (prize.image) {
                const imageUrl = await saveBase64ToFile(prize.image, 'prize-migrated');
                await prisma.prize.update({
                    where: { id: prize.id },
                    data: { image: imageUrl }
                });
                prizeCount++;
            }
        }

        const logoSetting = await prisma.setting.findUnique({ where: { key: 'eventLogo' } });
        let logoMigrated = false;
        if (logoSetting && logoSetting.value.startsWith('data:image')) {
            const logoUrl = await saveBase64ToFile(logoSetting.value, 'logo-migrated');
            await prisma.setting.update({
                where: { key: 'eventLogo' },
                data: { value: logoUrl }
            });
            logoMigrated = true;
        }

        // Clean up DB size
        await prisma.$executeRawUnsafe('VACUUM');

        res.json({
            success: true,
            migratedPrizes: prizeCount,
            migratedLogo: logoMigrated,
            message: 'Migration completed and database vacuumed.'
        });
    } catch (error) {
        console.error('Migration failed:', error);
        res.status(500).json({ error: 'Migration failed' });
    }
});

// --- Winner Flow Composite Action ---

app.post('/api/winner', async (req, res) => {
    try {
        const { winnerId, prizeId } = req.body;

        // Fetch participant and prize details first
        const participant = await prisma.participant.findUnique({ where: { id: winnerId } });
        const prize = await prisma.prize.findUnique({ where: { id: prizeId } });

        if (!participant || !prize) {
            res.status(404).json({ error: "Participant or Prize not found" });
            return;
        }

        await prisma.$transaction([
            // 1. Update Participant ONLY if prize is NORMAL
            ...(prize.category === 'NORMAL' ? [
                prisma.participant.update({
                    where: { id: winnerId },
                    data: { hasWon: true }
                })
            ] : []),
            // 2. Update Prize with winner details
            prisma.prize.update({
                where: { id: prizeId },
                data: {
                    isAwarded: true,
                    winnerName: participant.name,
                    winnerBatch: participant.batch
                }
            }),
            // 3. Update Global Settings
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
        console.error(error);
        res.status(500).json({ error: "Failed to process winner" });
    }
});


// --- Image Re-compression ---

/**
 * POST /api/optimize-images
 * Scans the uploads directory and re-compresses all existing images.
 */
app.post('/api/reset-round', async (req, res) => {
    try {
        await prisma.$transaction([
            prisma.setting.upsert({ where: { key: 'stage' }, update: { value: 'STANDBY' }, create: { key: 'stage', value: 'STANDBY' } }),
            prisma.setting.upsert({ where: { key: 'currentPrizeId' }, update: { value: '' }, create: { key: 'currentPrizeId', value: '' } }),
            prisma.setting.upsert({ where: { key: 'selectedBatch' }, update: { value: '' }, create: { key: 'selectedBatch', value: '' } }),
            prisma.setting.upsert({ where: { key: 'selectedWinnerId' }, update: { value: '' }, create: { key: 'selectedWinnerId', value: '' } }),
        ]);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: "Failed to reset round" });
    }
});

app.post('/api/reset-data', async (req, res) => {
    try {
        // Clear all tables
        await prisma.$transaction([
            prisma.participant.deleteMany(),
            prisma.prize.deleteMany(),
            prisma.setting.deleteMany(),
            // Re-init default stage
            prisma.setting.create({ data: { key: 'stage', value: 'ADMIN' } })
        ]);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: "Failed to reset data" });
    }
});


app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
