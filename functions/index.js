const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');

const geminiApiKey = defineSecret('GEMINI_API_KEY');

exports.api = onRequest({ secrets: [geminiApiKey], cors: true }, async (req, res) => {
  if (req.path === '/api/health') {
    return res.json({
      ok: true,
      service: 'CAMPUS CREW Firebase Function',
      geminiConfigured: Boolean(geminiApiKey.value()),
    });
  }

  if (req.path === '/api/ai/reschedule' && req.method === 'POST') {
    const apiKey = geminiApiKey.value();
    if (!apiKey) {
      return res.json({ source: 'local-fallback', suggestions: null });
    }

    try {
      const { request, affectedClasses, availableLecturers, availableRooms, freePeriods } = req.body;
      const prompt = `You are an AI Academic Timetable Scheduler for UBDT College of Engineering, Davangere.
Request: ${JSON.stringify(request)}
Affected: ${JSON.stringify(affectedClasses)}
Available Lecturers: ${JSON.stringify(availableLecturers)}
Available Rooms: ${JSON.stringify(availableRooms)}
Free Periods: ${JSON.stringify(freePeriods)}
Return ONLY valid JSON: { "suggestions": [ { "originalSlotId": "", "strategy": "substitute_lecturer"|"reschedule_slot", "newDay": "", "newPeriod": "", "newLecturerId": "", "newLecturerName": "", "newRoomId": "", "newRoomName": "", "reasoning": "" } ] }`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
          }),
        }
      );
      const data = await response.json();
      const parsed = JSON.parse(data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
      return res.json({ source: 'gemini-api', suggestions: parsed.suggestions || [] });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  return res.status(404).json({ error: 'Not found' });
});
