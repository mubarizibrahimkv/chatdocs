import fs from 'fs';
import path from 'path';

export const ensureDirectoriesExist = () => {
    const uploadsDir = path.join(process.cwd(), 'uploads');
    
    if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
        console.log(`Created uploads directory: ${uploadsDir}`);
    }
    
    return uploadsDir;
};
