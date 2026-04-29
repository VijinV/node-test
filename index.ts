import express, { Request, Response } from 'express';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;


interface ApiResponse {
  status: string;
  message: string;
  data?: any;
  timestamp: string;
}


app.get('/api/v1/health', async (req: Request, res: Response) => {
  const healthFilePath = path.join(__dirname, 'health.json');
  
  const healthData: ApiResponse = {
    status: 'success',
    message: 'Server is up and running',
    timestamp: new Date().toISOString()
  };

  try {
    let logs: ApiResponse[] = [];

    // Read and parse existing logs
    try {
      const fileContent = await fs.readFile(healthFilePath, 'utf-8');
      
      if (fileContent.trim()) {
        // Robust cleanup: find all valid JSON objects
        // We'll use a simple but effective approach: 
        // 1. Replace potential separators between objects with commas
        // 2. Wrap in [ ] if not already there
        // 3. Parse and filter
        
        let normalized = fileContent.trim();
        
        // If it's already a JSON array, parse it directly
        if (normalized.startsWith('[') && normalized.endsWith(']')) {
          try {
            logs = JSON.parse(normalized);
          } catch (e) {
            // If it fails (maybe it's a mix), continue to extraction
          }
        }
        
        if (logs.length === 0) {
          // Extract using regex as a fallback
          const matches = normalized.match(/\{[\s\S]*?\}/g);
          if (matches) {
            logs = matches
              .map(m => {
                try { return JSON.parse(m); } 

                
                catch (e) { return null; }
              })
              .filter(log => log !== null);
          }
        }
      }
    } catch (error) {
      console.log('Starting fresh log file.');
    }

    // Add new health check
    logs.push(healthData);
    
    // Save everything back as a pretty-printed JSON array
    await fs.writeFile(healthFilePath, JSON.stringify(logs, null, 2));
    
    res.status(200).json({
      status: 'success',
      message: 'Health log recorded and format fixed',
      history: logs
    });
  } catch (error) {
    console.error('Error handling health check file:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to process health check log file',
      timestamp: new Date().toISOString()
    });
  }
});


app.get('/', (req: Request, res: Response) => {
  res.send('Node API is active. Go to /api/v1/health for health check.');
});

app.listen(PORT, () => {
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
  console.log(`🏥 Health check at http://localhost:${PORT}/api/v1/health`);
});
