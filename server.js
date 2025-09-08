const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const app = express();

app.use(express.json());
app.use(express.static(__dirname)); // Serve static files

// API endpoint to update CSV
app.post('/api/update-csv', async (req, res) => {
    try {
        const { csvContent } = req.body;
        const csvPath = path.join(__dirname, 'SQL sheets', 'LoginData.csv');
        
        // Ensure directory exists
        await fs.mkdir(path.dirname(csvPath), { recursive: true });
        
        // Write CSV content
        await fs.writeFile(csvPath, csvContent, 'utf8');
        
        res.json({ success: true, message: 'CSV updated successfully' });
    } catch (error) {
        console.error('Error updating CSV:', error);
        res.status(500).json({ success: false, message: 'Failed to update CSV' });
    }
});

app.listen(3000, () => {
    console.log('Server running on http://localhost:3000');
});