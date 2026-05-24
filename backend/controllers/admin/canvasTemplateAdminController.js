import { renderTemplatePreviewJob } from "../../jobs/renderTemplatePreview.job.js";

export async function renderPreview(req, res) {
  const { id } = req.params;
  const { revision } = req.body;

  await renderTemplatePreviewJob({ templateId: id, revision });

  res.json({ ok: true });
}
