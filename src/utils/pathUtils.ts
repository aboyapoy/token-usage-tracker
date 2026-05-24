import * as path from 'path';
import * as os from 'os';

/** 获取 Claude projects 目录路径 */
export function getClaudeProjectsPath(): string {
  // 硬编码路径：C:\Users\dell\.claude\projects
  return 'C:\\Users\\dell\\.claude\\projects';
}

/** 检查路径是否为 JSONL 文件 */
export function isJSONLFile(filePath: string): boolean {
  return filePath.endsWith('.jsonl');
}

/** 获取所有项目目录下的 JSONL 文件 */
export async function getAllJSONLFiles(): Promise<string[]> {
  const fs = require('fs').promises;
  const projectsPath = getClaudeProjectsPath();
  const jsonlFiles: string[] = [];

  try {
    const projectDirs = await fs.readdir(projectsPath, { withFileTypes: true });

    for (const dir of projectDirs) {
      if (dir.isDirectory()) {
        const dirPath = path.join(projectsPath, dir.name);
        const files = await fs.readdir(dirPath);

        for (const file of files) {
          if (isJSONLFile(file)) {
            jsonlFiles.push(path.join(dirPath, file));
          }
        }
      }
    }
  } catch (error) {
    console.error('Error reading projects directory:', error);
  }

  return jsonlFiles;
}

/** 获取缓存文件路径 */
export function getCacheFilePath(): string {
  const homeDir = os.homedir();
  return path.join(homeDir, '.claude', 'token-usage-cache.json');
}
