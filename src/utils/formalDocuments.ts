import { OrgChartRole, SstPolicyConfig } from '../types/gastrobar';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function triggerHtmlDownload(filename: string, html: string) {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function getPolicyCommitmentsList(policy: SstPolicyConfig): string[] {
  return [
    policy.includeLegalCommitments.hazardControl
      ? 'Identificar los peligros, evaluar y valorar los riesgos mediante la metodología GTC 45 (térmicos, locativos, mecánicos, químicos, biológicos y psicosociales) y determinar los respectivos controles en la fuente, el medio y el trabajador.'
      : null,
    policy.includeLegalCommitments.legalCompliance
      ? 'Cumplir estrictamente la normatividad nacional vigente aplicable en materia de riesgos laborales y Seguridad y Salud en el Trabajo (Decreto 1072 de 2015, Resolución 0312 de 2019 y normas sectoriales).'
      : null,
    policy.includeLegalCommitments.continuousImprovement
      ? 'Proteger la seguridad y salud de todos los trabajadores, contratistas y partes interesadas mediante la mejora continua del Sistema de Gestión de la Seguridad y Salud en el Trabajo (SG-SST).'
      : null,
    policy.includeLegalCommitments.resourceAllocation
      ? 'Asignar oportunamente los recursos financieros, técnicos, físicos y humanos necesarios para el diseño, ejecución y verificación de las acciones preventivas del SG-SST.'
      : null,
    policy.includeLegalCommitments.workerParticipation
      ? 'Fomentar la consulta, capacitación, toma de conciencia y participación activa de todos los trabajadores y del Comité Paritario / Vigía de SST.'
      : null,
  ].filter((item): item is string => Boolean(item));
}

export function buildFormalPolicyPlainText(policy: SstPolicyConfig): string {
  const commitments = getPolicyCommitmentsList(policy);

  return [
    `FORMATO FORMAL DE POLÍTICA DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)`,
    `Empresa: ${policy.companyName} | NIT: ${policy.nit}`,
    `Actividad Económica: ${policy.activity}`,
    `Código: FOR-SST-POL-01 | Versión: 01 | Emisión: ${policy.issueDate} | Vigencia: ${policy.validUntil}`,
    ``,
    `1. DECLARACIÓN DE LA ALTA DIRECCIÓN`,
    `La Gerencia de ${policy.companyName} (NIT ${policy.nit}), empresa dedicada a ${policy.activity}, establece como prioridad estratégica el cuidado integral de la vida, la salud física y el bienestar psicosocial de todos sus trabajadores, contratistas, proveedores y visitantes, comprometiéndose formalmente a liderar la prevención de accidentes de trabajo y enfermedades laborales.`,
    ``,
    `2. ALCANCE DE APLICACIÓN`,
    policy.customScopeNote,
    ``,
    `3. COMPROMISOS OBLIGATORIOS POR LEY (DECRETO 1072 DE 2015)`,
    ...commitments.map((c, idx) => `${idx + 1}. ${c}`),
    ``,
    `4. DIVULGACIÓN, REVISIÓN Y VIGENCIA`,
    `Esta Política de Seguridad y Salud en el Trabajo será comunicada a todo el personal a través de correo institucional con acuse de lectura y publicada en lugares visibles del establecimiento. Será revisada como mínimo una (1) vez al año o cuando existan cambios significativos en la legislación o en los procesos operativos.`,
    ``,
    `Gerente / Representante Legal: ${policy.gerenteName}`,
    `Estado de firma: ${policy.signedByGerente ? 'FIRMADO Y VALIDADO POR GERENCIA' : 'PENDIENTE DE FIRMA GERENCIAL'}`,
  ].join('\n');
}

export function buildFormalPolicyHtml(policy: SstPolicyConfig, trackingCode?: string): string {
  const commitments = getPolicyCommitmentsList(policy);

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Formato Formal Política de SST - ${escapeHtml(policy.companyName)}</title>
  <style>
    @page { size: letter; margin: 18mm; }
    body { font-family: Arial, Helvetica, sans-serif; color: #18181b; margin: 36px auto; max-width: 820px; line-height: 1.55; }
    .ctrl-table { width: 100%; border-collapse: collapse; margin-bottom: 22px; font-size: 12px; }
    .ctrl-table td, .ctrl-table th { border: 1.5px solid #27272a; padding: 8px 10px; vertical-align: middle; }
    .brand-cell { width: 28%; text-align: center; font-weight: 800; color: #b91c1c; font-size: 14px; background: #fff7ed; }
    .title-cell { width: 46%; text-align: center; font-weight: 800; font-size: 14px; color: #18181b; }
    .meta-cell { width: 26%; font-size: 11px; color: #3f3f46; }
    .section-title { background: #ea580c; color: #ffffff; font-size: 12px; font-weight: 700; padding: 6px 10px; margin-top: 18px; margin-bottom: 10px; letter-spacing: 0.3px; text-transform: uppercase; }
    .scope-box { background: #fff7ed; border: 1px solid #fdba74; padding: 12px 14px; border-radius: 6px; font-size: 13px; margin: 14px 0; }
    p { font-size: 13.5px; text-align: justify; margin: 10px 0; }
    ul { padding-left: 20px; margin: 10px 0; }
    li { margin-bottom: 7px; font-size: 13px; text-align: justify; }
    .sig-grid { display: flex; justify-content: space-between; gap: 24px; margin-top: 38px; padding-top: 18px; border-top: 1px solid #d4d4d8; font-size: 12.5px; }
    .sig-box { flex: 1; }
    .sig-line { border-top: 1.5px solid #18181b; margin-top: 36px; padding-top: 6px; font-weight: 700; }
    .valid-tag { margin-top: 6px; font-size: 11.5px; font-weight: 700; color: ${policy.signedByGerente ? '#c2410c' : '#b91c1c'}; }
  </style>
</head>
<body>
  <table class="ctrl-table">
    <tr>
      <td class="brand-cell" rowspan="3">
        ${escapeHtml(policy.companyName)}<br/>
        <span style="font-size:11px; font-weight:600; color:#52525b;">NIT: ${escapeHtml(policy.nit)}</span>
      </td>
      <td class="title-cell" rowspan="3">
        FORMATO FORMAL DE POLÍTICA DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)
      </td>
      <td class="meta-cell"><strong>Código:</strong> FOR-SST-POL-01</td>
    </tr>
    <tr>
      <td class="meta-cell"><strong>Versión:</strong> 01 · Vigente</td>
    </tr>
    <tr>
      <td class="meta-cell"><strong>Emisión:</strong> ${escapeHtml(policy.issueDate)}<br/><strong>Vigencia:</strong> ${escapeHtml(policy.validUntil)}${trackingCode ? `<br/><strong>Ref.:</strong> ${escapeHtml(trackingCode)}` : ''}</td>
    </tr>
  </table>

  <div class="section-title">1. Declaración de la Alta Dirección</div>
  <p>
    La Gerencia de <strong>${escapeHtml(policy.companyName)}</strong> (NIT ${escapeHtml(policy.nit)}), empresa dedicada a <strong>${escapeHtml(policy.activity)}</strong>, establece como prioridad estratégica el cuidado integral de la vida, la salud física y el bienestar psicosocial de todos sus trabajadores, contratistas, proveedores y visitantes, comprometiéndose formalmente a liderar la prevención de accidentes de trabajo y enfermedades laborales.
  </p>

  <div class="scope-box">
    <strong>2. Alcance de Aplicación:</strong><br/>
    ${escapeHtml(policy.customScopeNote)}
  </div>

  <div class="section-title">3. Compromisos Obligatorios por Ley (Decreto 1072 de 2015)</div>
  <ul>
    ${commitments.map((c) => `<li>${escapeHtml(c)}</li>`).join('\n    ')}
  </ul>

  <div class="section-title">4. Divulgación, Revisión y Vigencia</div>
  <p>
    Esta Política de Seguridad y Salud en el Trabajo será comunicada a todo el personal a través de correo institucional con acuse de lectura y publicada en lugares visibles del establecimiento. Será revisada como mínimo una (1) vez al año o cuando existan cambios significativos en la legislación o en los procesos operativos.
  </p>

  <div class="sig-grid">
    <div class="sig-box">
      <div class="sig-line">${escapeHtml(policy.gerenteName)}</div>
      <div>Gerente / Representante Legal</div>
      <div class="valid-tag">${policy.signedByGerente ? 'FIRMADO Y VALIDADO POR GERENCIA' : 'PENDIENTE DE FIRMA GERENCIAL'}</div>
    </div>
    <div class="sig-box" style="text-align:right;">
      <div class="sig-line">Documento Formal #1 (Formato Independiente)</div>
      <div>Sistema de Gestión SG-SST · Código SST-POL-01</div>
      <div style="font-size:11px; color:#52525b;">Fecha de emisión: ${escapeHtml(policy.issueDate)}</div>
    </div>
  </div>
</body>
</html>`;
}

export function buildFormalRoleResponsibilitiesHtml(
  role: OrgChartRole,
  policy: SstPolicyConfig,
  trackingCode?: string
): string {
  const roleCode = `FOR-SST-RSP-${role.title
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .slice(0, 6)}`;
  const todayIso = new Date().toISOString().slice(0, 10);

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Formato Formal Responsabilidades SST - ${escapeHtml(role.title)}</title>
  <style>
    @page { size: letter; margin: 18mm; }
    body { font-family: Arial, Helvetica, sans-serif; color: #18181b; margin: 36px auto; max-width: 820px; line-height: 1.55; }
    .ctrl-table { width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 12px; }
    .ctrl-table td, .ctrl-table th { border: 1.5px solid #27272a; padding: 8px 10px; vertical-align: middle; }
    .brand-cell { width: 28%; text-align: center; font-weight: 800; color: #b91c1c; font-size: 14px; background: #fff7ed; }
    .title-cell { width: 46%; text-align: center; font-weight: 800; font-size: 13.5px; color: #18181b; }
    .meta-cell { width: 26%; font-size: 11px; color: #3f3f46; }
    .info-table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 12.5px; }
    .info-table th { background: #f4f4f5; text-align: left; width: 22%; padding: 7px 10px; border: 1px solid #d4d4d8; color: #3f3f46; }
    .info-table td { padding: 7px 10px; border: 1px solid #d4d4d8; width: 28%; font-weight: 600; }
    .section-title { background: #b91c1c; color: #ffffff; font-size: 12px; font-weight: 700; padding: 6px 10px; margin-top: 18px; margin-bottom: 10px; letter-spacing: 0.3px; text-transform: uppercase; }
    .section-title-orange { background: #ea580c; }
    p { font-size: 13px; text-align: justify; margin: 10px 0; }
    ul { padding-left: 20px; margin: 10px 0; }
    li { margin-bottom: 6px; font-size: 13px; text-align: justify; }
    .ack-box { margin-top: 24px; border: 1.5px solid #ea580c; background: #fff7ed; padding: 14px; border-radius: 6px; font-size: 12.5px; }
    .sig-grid { display: flex; justify-content: space-between; gap: 28px; margin-top: 34px; font-size: 12.5px; }
    .sig-box { flex: 1; }
    .sig-line { border-top: 1.5px solid #18181b; margin-top: 34px; padding-top: 6px; font-weight: 700; }
  </style>
</head>
<body>
  <table class="ctrl-table">
    <tr>
      <td class="brand-cell" rowspan="3">
        ${escapeHtml(policy.companyName)}<br/>
        <span style="font-size:11px; font-weight:600; color:#52525b;">NIT: ${escapeHtml(policy.nit)}</span>
      </td>
      <td class="title-cell" rowspan="3">
        FORMATO FORMAL DE ASIGNACIÓN DE FUNCIONES Y RESPONSABILIDADES EN SST POR CARGO
      </td>
      <td class="meta-cell"><strong>Código:</strong> ${escapeHtml(roleCode)}</td>
    </tr>
    <tr>
      <td class="meta-cell"><strong>Versión:</strong> 01 · Vigente</td>
    </tr>
    <tr>
      <td class="meta-cell"><strong>Fecha:</strong> ${todayIso}${trackingCode ? `<br/><strong>Ref.:</strong> ${escapeHtml(trackingCode)}` : ''}</td>
    </tr>
  </table>

  <table class="info-table">
    <tr>
      <th>Cargo Evaluado</th>
      <td>${escapeHtml(role.title)}</td>
      <th>Nivel Jerárquico</th>
      <td>${escapeHtml(role.hierarchyLevel)}</td>
    </tr>
    <tr>
      <th>Trabajador Asignado</th>
      <td>${escapeHtml(role.assignedPerson)}</td>
      <th>Correo Notificación</th>
      <td>${escapeHtml(role.workerEmail)}</td>
    </tr>
    <tr>
      <th>Reporta a</th>
      <td>${escapeHtml(role.reportsTo)}</td>
      <th>Vigencia SG-SST</th>
      <td>Hasta ${escapeHtml(policy.validUntil)}</td>
    </tr>
  </table>

  <p>
    En cumplimiento del <strong>Decreto 1072 de 2015</strong> (Artículos 2.2.4.6.8 y 2.2.4.6.10) y la <strong>Resolución 0312 de 2019</strong>, la Gerencia de <strong>${escapeHtml(policy.companyName)}</strong> formaliza mediante el presente documento independiente las funciones operativas y las responsabilidades obligatorias en Seguridad y Salud en el Trabajo (SST) asignadas al cargo de <strong>${escapeHtml(role.title)}</strong>.
  </p>

  <div class="section-title section-title-orange">1. Funciones Generales del Cargo</div>
  <ul>
    ${role.generalFunctions.map((f) => `<li>${escapeHtml(f)}</li>`).join('\n    ')}
  </ul>

  <div class="section-title">2. Responsabilidades Específicas y Obligatorias en SST</div>
  <ul>
    ${role.sstResponsibilities.map((r) => `<li>${escapeHtml(r)}</li>`).join('\n    ')}
  </ul>

  <div class="ack-box">
    <strong>3. Constancia de Recibido, Lectura y Toma de Conciencia:</strong><br/>
    Yo, <strong>${escapeHtml(role.assignedPerson)}</strong>, identificado(a) en el cargo de <strong>${escapeHtml(role.title)}</strong>, manifiesto que he recibido formalmente este documento junto con la Política de SST de la empresa, comprometiéndome a cumplir con los estándares de seguridad, uso de EPP, reporte de condiciones inseguras y participación activa en el SG-SST.
  </div>

  <div class="sig-grid">
    <div class="sig-box">
      <div class="sig-line">${escapeHtml(role.assignedPerson)}</div>
      <div>Firma del Trabajador · Cargo: ${escapeHtml(role.title)}</div>
      <div style="font-size:11px; color:#52525b;">C.C.: ______________________ Fecha: ____/____/______</div>
    </div>
    <div class="sig-box">
      <div class="sig-line">${escapeHtml(policy.gerenteName)}</div>
      <div>Gerente / Representante Legal</div>
      <div style="font-size:11px; color:#c2410c; font-weight:700;">Documento Formal #2 (Formato Independiente por Cargo)</div>
    </div>
  </div>
</body>
</html>`;
}

export function downloadFormalPolicyHtml(policy: SstPolicyConfig, trackingCode?: string) {
  const html = buildFormalPolicyHtml(policy, trackingCode);
  triggerHtmlDownload('Formato-1-Politica-SST-Palos-Llanos.html', html);
}

export function downloadFormalRoleHtml(
  role: OrgChartRole,
  policy: SstPolicyConfig,
  trackingCode?: string
) {
  const slug = role.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const html = buildFormalRoleResponsibilitiesHtml(role, policy, trackingCode);
  triggerHtmlDownload(`Formato-2-Responsabilidades-${slug}.html`, html);
}

export function downloadBothFormalFormatsHtml(
  role: OrgChartRole,
  policy: SstPolicyConfig,
  trackingCode?: string
) {
  downloadFormalPolicyHtml(policy, trackingCode);
  setTimeout(() => {
    downloadFormalRoleHtml(role, policy, trackingCode);
  }, 180);
}
