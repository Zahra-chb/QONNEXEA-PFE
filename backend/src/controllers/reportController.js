// backend/src/controllers/reportController.js

const PDFDocument = require('pdfkit');
const { Ticket, Service, Counter } = require('../models');
const { Op } = require('sequelize');
const fs = require('fs');
const path = require('path');

const reportsDir = path.join(__dirname, '../../reports');

// Créer le dossier reports s'il n'existe pas
if (!fs.existsSync(reportsDir)) {
  fs.mkdirSync(reportsDir, { recursive: true });
}

const reportController = {
  // Générer et exporter un rapport PDF
  async exportReport(req, res) {
    try {
      const { date } = req.query;
      
      if (!date) {
        return res.status(400).json({ success: false, error: 'Date parameter required' });
      }
      
      console.log('📄 Generating report for date:', date);
      
      const startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + 1);
      
      const tickets = await Ticket.findAll({
        where: { createdAt: { [Op.between]: [startDate, endDate] } },
        include: [
          { model: Service, as: 'ticketService', attributes: ['name', 'code'] },
          { model: Counter, as: 'ticketCounter', attributes: ['number'] }
        ],
        order: [['createdAt', 'DESC']]
      });
      
      if (tickets.length === 0) {
        return res.status(404).json({ 
          success: false, 
          error: 'No tickets found for this date. The day is not finished yet or no tickets were created.' 
        });
      }
      
      // Calculer les statistiques
      const totalTickets = tickets.length;
      const completedTickets = tickets.filter(t => t.status === 'completed').length;
      const missedTickets = tickets.filter(t => t.status === 'missed' || t.status === 'cancelled').length;
      const waitingTickets = tickets.filter(t => t.status === 'waiting').length;
      
      // Calculer le temps d'attente moyen
      let totalWait = 0;
      let waitCount = 0;
      tickets.forEach(t => {
        if (t.called_at) {
          const waitTime = (new Date(t.called_at) - new Date(t.createdAt)) / 60000;
          if (waitTime > 0 && waitTime <= 60) {
            totalWait += waitTime;
            waitCount++;
          }
        }
      });
      const avgWait = waitCount > 0 ? (totalWait / waitCount).toFixed(1) : 0;
      
      // Répartition par service
      const serviceMap = {};
      tickets.forEach(t => {
        const serviceName = t.ticketService?.name || 'Unknown';
        serviceMap[serviceName] = (serviceMap[serviceName] || 0) + 1;
      });
      
      // Créer le PDF
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const filename = `report_${date}.pdf`;
      const filepath = path.join(reportsDir, filename);
      
      const stream = fs.createWriteStream(filepath);
      doc.pipe(stream);
      
      // En-tête
      doc.fontSize(24).font('Helvetica-Bold').fillColor('#0B2E59').text('AGB QONNEXA', { align: 'center' });
      doc.fontSize(14).font('Helvetica').fillColor('#666666').text(`Daily Report - ${date}`, { align: 'center' });
      doc.moveDown(1);
      
      doc.strokeColor('#0B2E59').lineWidth(1).moveTo(50, doc.y).lineTo(550, doc.y).stroke();
      doc.moveDown(1);
      
      // Section Résumé
      doc.fontSize(16).font('Helvetica-Bold').fillColor('#0B2E59').text('📊 Summary', { underline: true });
      doc.moveDown(0.5);
      
      const startY = doc.y;
      const boxWidth = 100;
      const boxHeight = 70;
      const spacing = 20;
      const stats = [
        { label: 'Total Tickets', value: totalTickets, color: '#0B2E59' },
        { label: 'Completed', value: completedTickets, color: '#28a745' },
        { label: 'Missed', value: missedTickets, color: '#dc3545' },
        { label: 'Waiting', value: waitingTickets, color: '#ffc107' },
        { label: 'Avg Wait', value: `${avgWait} min`, color: '#17a2b8' }
      ];
      
      stats.forEach((stat, i) => {
        const x = 50 + (boxWidth + spacing) * i;
        doc.rect(x, startY, boxWidth, boxHeight).fill('#f8f9fa');
        doc.fillColor('#333333').fontSize(12).font('Helvetica').text(stat.label, x + 10, startY + 10, { width: boxWidth - 20, align: 'center' });
        doc.fillColor(stat.color).fontSize(20).font('Helvetica-Bold').text(stat.value.toString(), x + 10, startY + 30, { width: boxWidth - 20, align: 'center' });
      });
      
      doc.moveDown(4);
      
      // Section Répartition par service
      doc.fontSize(14).font('Helvetica-Bold').fillColor('#0B2E59').text('📋 Service Distribution', { underline: true });
      doc.moveDown(0.5);
      
      let y = doc.y;
      Object.entries(serviceMap).forEach(([service, count], index) => {
        const percentage = ((count / totalTickets) * 100).toFixed(1);
        doc.fillColor('#333333').fontSize(11).font('Helvetica').text(`${service}: ${count} tickets (${percentage}%)`, 60, y + (index * 20));
      });
      
      doc.moveDown(2);
      
      // Section Tickets
      doc.fontSize(14).font('Helvetica-Bold').fillColor('#0B2E59').text('🎫 Ticket Details', { underline: true });
      doc.moveDown(0.5);
      
      // En-tête du tableau
      const tableTop = doc.y;
      const columns = [40, 80, 80, 80, 80, 100];
      const headers = ['#', 'Ticket', 'Service', 'Status', 'Wait', 'Created'];
      
      doc.fillColor('#0B2E59').fontSize(10).font('Helvetica-Bold');
      let xPos = 50;
      headers.forEach((header, i) => {
        doc.text(header, xPos, tableTop, { width: columns[i], align: 'left' });
        xPos += columns[i];
      });
      
      doc.moveDown(0.5);
      doc.strokeColor('#E0E0E0').lineWidth(0.5).moveTo(50, doc.y).lineTo(550, doc.y).stroke();
      doc.moveDown(0.3);
      
      // Lignes du tableau
      let rowY = doc.y;
      tickets.slice(0, 30).forEach((ticket, index) => {
        if (rowY > 700) {
          doc.addPage();
          rowY = 50;
        }
        
        const statusColor = ticket.status === 'completed' ? '#28a745' : 
                            ticket.status === 'waiting' ? '#ffc107' : 
                            ticket.status === 'missed' ? '#dc3545' : '#666';
        
        const waitTime = ticket.called_at ? Math.floor((new Date(ticket.called_at) - new Date(ticket.createdAt)) / 60000) : 'N/A';
        
        doc.fillColor('#333333').fontSize(9).font('Helvetica');
        let xPos2 = 50;
        doc.text((index + 1).toString(), xPos2, rowY, { width: columns[0] });
        xPos2 += columns[0];
        doc.text(ticket.ticket_number, xPos2, rowY, { width: columns[1] });
        xPos2 += columns[1];
        doc.text(ticket.ticketService?.name || 'N/A', xPos2, rowY, { width: columns[2] });
        xPos2 += columns[2];
        doc.fillColor(statusColor).text(ticket.status, xPos2, rowY, { width: columns[3] });
        xPos2 += columns[3];
        doc.fillColor('#333333').text(waitTime === 'N/A' ? 'N/A' : `${waitTime} min`, xPos2, rowY, { width: columns[4] });
        xPos2 += columns[4];
        doc.text(new Date(ticket.createdAt).toLocaleString(), xPos2, rowY, { width: columns[5], fontSize: 8 });
        
        rowY += 22;
      });
      
      // Pied de page
      const totalPages = doc.bufferedPageRange().count;
      for (let i = 0; i < totalPages; i++) {
        doc.switchToPage(i);
        doc.fillColor('#999999').fontSize(8).font('Helvetica').text(
          `Report generated on ${new Date().toLocaleString()} - AGB QONNEXA`,
          50, doc.page.height - 40, { align: 'center', width: doc.page.width - 100 }
        );
      }
      
      doc.end();
      
      stream.on('finish', () => {
        console.log(`✅ Report saved: ${filepath}`);
        res.download(filepath, filename, (err) => {
          if (err) {
            console.error('Error sending file:', err);
          }
        });
      });
      
      stream.on('error', (err) => {
        console.error('Error writing PDF:', err);
        res.status(500).json({ success: false, error: err.message });
      });
      
    } catch (error) {
      console.error('❌ Error generating report:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  },
  
  // Récupérer la liste des rapports sauvegardés
  async getReportsList(req, res) {
    try {
      const files = fs.readdirSync(reportsDir);
      const reports = files
        .filter(f => f.endsWith('.pdf'))
        .map(f => {
          const match = f.match(/report_(.*)\.pdf/);
          const stats = fs.statSync(path.join(reportsDir, f));
          return {
            id: f,
            date: match ? match[1] : f,
            filename: f,
            size: stats.size,
            created_at: stats.birthtime
          };
        })
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      
      res.json({ success: true, reports });
    } catch (error) {
      console.error('Error getting reports list:', error);
      res.json({ success: true, reports: [] });
    }
  }
};

module.exports = reportController;