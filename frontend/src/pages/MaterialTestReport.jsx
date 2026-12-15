import React, { useState, useEffect } from 'react';
import axios from '../api/axios';
import { toast } from 'react-hot-toast';
import Skeleton from '../components/Skeleton';
import { PartNameSelect } from '../components/PartNameSelect';

// Import Sakthi Auto logo
import sakthiAutoLogo from '../assets/sakthi_auto_logo.png';

const formatDateDot = (isoStr) => {
  if (!isoStr) {
    const d = new Date();
    return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
  }
  const clean = String(isoStr).split('T')[0];
  const parts = clean.split('-');
  if (parts.length === 3) {
    return `${parts[2]}.${parts[1]}.${parts[0]}`;
  }
  return isoStr;
};

const formatSpecRange = (min, max, unitLabel = '') => {
  const hasMin = min !== null && min !== undefined && min !== '';
  const hasMax = max !== null && max !== undefined && max !== '';
  if (hasMin && hasMax) {
    return `${min} - ${max}${unitLabel}`;
  }
  if (hasMin) {
    return `${min} or More${unitLabel}`;
  }
  if (hasMax) {
    return `${max} or less${unitLabel}`;
  }
  return '';
};

const initialFormState = {
  // Header Info
  customer: 'M/S MARUTI SUZUKI INDIA LTD.',
  partNameText: '',
  partNo: '',
  revDate: '- /',
  materialSpec: '',
  tcNo: '001',
  issueDate: formatDateDot(),
  dateCodeText: '',

  // Specification Limits (all editable text)
  specC: '',
  specSi: '',
  specMn: '',
  specS: '',
  specCu: '',
  specSn: '',
  specMg: '',
  specNodularity: '',
  specNoduleCount: '',
  specPearlite: '',
  specImpurities: 'Criteria As per Drg Sheet 2 of 2',
  specSurfaceHardness: '',
  specCutHardness: '',
  specTensile: '',
  specYield02: '',
  specYield05: '',
  specElongation: '',
  specImpactUnnotch: '',
  specImpactUnotch: '',
  specXray: 'INTERNAL DEFECTS DIA 2 mm (Max)',
  specMpi: 'Free from surface cracks',
  specRemarks: '-----',

  // Observed Values (all editable)
  obsMinC: '', obsMaxC: '',
  obsMinSi: '', obsMaxSi: '',
  obsMinMn: '', obsMaxMn: '',
  obsMinS: '', obsMaxS: '',
  obsMinCu: '', obsMaxCu: '',
  obsMinSn: '', obsMaxSn: '',
  obsMinMg: '', obsMaxMg: '',

  obsNodularity: '',
  obsMinNoduleCount: '', obsMaxNoduleCount: '',
  obsMinPearlite: '', obsMaxPearlite: '',
  obsImpurities: 'O.K',

  obsMinSurfaceHardness: '', obsMaxSurfaceHardness: '',
  obsMinCutHardness: '', obsMaxCutHardness: '',
  obsMinTensile: '', obsMaxTensile: '',
  obsMinYield02: '', obsMaxYield02: '',
  obsMinYield05: '', obsMaxYield05: '',
  obsMinElongation: '', obsMaxElongation: '',
  obsMinImpactUnnotch: '', obsMaxImpactUnnotch: '',
  obsMinImpactUnotch: '', obsMaxImpactUnotch: '',

  obsXray: 'within the acceptable limit',
  obsMpi: 'Free from surface cracks',
  obsRemarks: 'OK',
};

const MaterialTestReport = () => {
  const [partName, setPartName] = useState('');
  const [dateCode, setDateCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [processedLogo, setProcessedLogo] = useState('');
  const [formData, setFormData] = useState(initialFormState);

  // Strip dark background from logo for clean white paper printing
  useEffect(() => {
    const img = new Image();
    img.src = sakthiAutoLogo;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        if (r < 100 && g < 100 && b < 100 && Math.abs(r - g) < 20 && Math.abs(g - b) < 20) {
          data[i + 3] = 0;
        } else if (r > 150 && g > 150 && b > 150 && Math.abs(r - g) < 15 && Math.abs(g - b) < 15) {
          data[i] = 20;
          data[i + 1] = 20;
          data[i + 2] = 20;
        }
      }

      ctx.putImageData(imageData, 0, 0);
      setProcessedLogo(canvas.toDataURL());
    };
  }, []);

  const handleFetchData = async (e) => {
    e.preventDefault();
    if (!partName) return toast.error('Please select a Part Name');
    if (!dateCode) return toast.error('Please enter a Date Code');

    setLoading(true);
    try {
      const res = await axios.get('/api/reports/material-test-report', {
        params: { partName, dateCode }
      });
      const data = res.data || {};
      const meta = data.partMetadata || {};
      const obs = data.observedValues || {};

      const fmt = (val) => (val !== null && val !== undefined) ? String(val) : '';

      const matSpecCombined = [meta.material, meta.specification ? `(${meta.specification})` : '']
        .filter(Boolean)
        .join(' ');
      const revCombined = `${meta.revNo || '-'} /${meta.revDate || ''}`;

      // Nodularity observed: if min === max show single value, else min - max
      const nodMin = fmt(obs.nodularity?.min);
      const nodMax = fmt(obs.nodularity?.max);
      const obsNodularityVal = nodMin && nodMax
        ? (nodMin === nodMax ? nodMin : `${nodMin} - ${nodMax}`)
        : (nodMin || nodMax || '');

      setFormData({
        customer: meta.customer || 'M/S MARUTI SUZUKI INDIA LTD.',
        partNameText: meta.name || partName,
        partNo: meta.partNo || '',
        revDate: revCombined,
        materialSpec: matSpecCombined,
        tcNo: '001',
        issueDate: formatDateDot(data.issueDate),
        dateCodeText: dateCode,

        // Specifications from DB (all editable)
        specC: formatSpecRange(meta.qcMinC, meta.qcMaxC),
        specSi: formatSpecRange(meta.qcMinSi, meta.qcMaxSi),
        specMn: formatSpecRange(meta.qcMinMn, meta.qcMaxMn),
        specS: formatSpecRange(meta.qcMinS, meta.qcMaxS),
        specCu: formatSpecRange(meta.qcMinCu, meta.qcMaxCu),
        specSn: formatSpecRange(meta.qcMinSn, meta.qcMaxSn),
        specMg: formatSpecRange(meta.qcMinMg, meta.qcMaxMg),
        specNodularity: formatSpecRange(meta.microMinNodularity, meta.microMaxNodularity),
        specNoduleCount: formatSpecRange(meta.microMinCount, meta.microMaxCount),
        specPearlite: formatSpecRange(meta.microMinPearlite, meta.microMaxPearlite),
        specImpurities: 'Criteria As per Drg Sheet 2 of 2',
        specSurfaceHardness: '',
        specCutHardness: '',
        specTensile: formatSpecRange(meta.tensileMinStrength, meta.tensileMaxStrength),
        specYield02: formatSpecRange(meta.tensileMinYield, meta.tensileMaxYield),
        specYield05: formatSpecRange(meta.tensileMinYield05, meta.tensileMaxYield05),
        specElongation: formatSpecRange(meta.tensileMinElongation, meta.tensileMaxElongation),
        specImpactUnnotch: formatSpecRange(meta.impactMinUnnotch, meta.impactMaxUnnotch),
        specImpactUnotch: formatSpecRange(meta.impactMinUnotch, meta.impactMaxUnotch),
        specXray: 'INTERNAL DEFECTS DIA 2 mm (Max)',
        specMpi: 'Free from surface cracks',
        specRemarks: '-----',

        // Observed values from DB (all editable)
        obsMinC: fmt(obs.c?.min), obsMaxC: fmt(obs.c?.max),
        obsMinSi: fmt(obs.si?.min), obsMaxSi: fmt(obs.si?.max),
        obsMinMn: fmt(obs.mn?.min), obsMaxMn: fmt(obs.mn?.max),
        obsMinS: fmt(obs.s?.min), obsMaxS: fmt(obs.s?.max),
        obsMinCu: fmt(obs.cu?.min), obsMaxCu: fmt(obs.cu?.max),
        obsMinSn: fmt(obs.sn?.min), obsMaxSn: fmt(obs.sn?.max),
        obsMinMg: fmt(obs.mg?.min), obsMaxMg: fmt(obs.mg?.max),

        obsNodularity: obsNodularityVal,
        obsMinNoduleCount: fmt(obs.noduleCount?.min), obsMaxNoduleCount: fmt(obs.noduleCount?.max),
        obsMinPearlite: fmt(obs.pearlitePercent?.min), obsMaxPearlite: fmt(obs.pearlitePercent?.max),
        obsImpurities: 'O.K',

        obsMinSurfaceHardness: '', obsMaxSurfaceHardness: '',
        obsMinCutHardness: '', obsMaxCutHardness: '',
        obsMinTensile: fmt(obs.tensileStrength?.min), obsMaxTensile: fmt(obs.tensileStrength?.max),
        obsMinYield02: fmt(obs.yieldStrength02?.min), obsMaxYield02: fmt(obs.yieldStrength02?.max),
        obsMinYield05: fmt(obs.yieldStrength05?.min), obsMaxYield05: fmt(obs.yieldStrength05?.max),
        obsMinElongation: fmt(obs.elongationPercent?.min), obsMaxElongation: fmt(obs.elongationPercent?.max),
        obsMinImpactUnnotch: fmt(obs.impactUnnotch?.min), obsMaxImpactUnnotch: fmt(obs.impactUnnotch?.max),
        obsMinImpactUnotch: fmt(obs.impactUnotch?.min), obsMaxImpactUnotch: fmt(obs.impactUnotch?.max),

        obsXray: 'within the acceptable limit',
        obsMpi: 'Free from surface cracks',
        obsRemarks: 'OK',
      });
      setShowReport(true);
      toast.success('Loaded DB values. Fill in or edit any remaining fields below.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load report data');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenManual = () => {
    setFormData({
      ...initialFormState,
      partNameText: partName || '',
      dateCodeText: dateCode || '',
      issueDate: formatDateDot(),
    });
    setShowReport(true);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePrint = () => {
    window.print();
  };

  const valOrDash = (v) => (v !== null && v !== undefined && String(v).trim() !== '' ? v : '—');

  return (
    <>
      <style>{`
        .mtr-search-card {
          background: #fff; border-radius: 14px; border: 1px solid #e2e8f0;
          box-shadow: 0 2px 8px rgba(0,0,0,0.06); padding: 22px 28px; margin-bottom: 24px;
        }
        .mtr-editor-section {
          background: #fff; border-radius: 14px; border: 1px solid #e2e8f0;
          padding: 22px 28px; margin-bottom: 28px; box-shadow: 0 2px 8px rgba(0,0,0,0.06);
        }
        .mtr-editor-title {
          font-size: 14px; font-weight: 700; color: #0f172a;
          padding: 6px 10px; border-radius: 6px; background: #f8fafc;
          margin-bottom: 14px; margin-top: 18px;
        }
        .mtr-grid-inputs {
          display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px;
        }
        .mtr-pair-inputs { display: flex; gap: 6px; }
        .mtr-actions { margin-top: 22px; display: flex; justify-content: flex-end; gap: 10px; }

        /* Printable Paper Preview */
        .mtr-paper-container {
          background: #f1f5f9; padding: 20px; display: flex; justify-content: center; overflow-x: auto;
        }
        .mtr-paper {
          background: #fff; width: 297mm; min-height: 202mm; padding: 6mm;
          box-shadow: 0 4px 20px rgba(0,0,0,0.15); box-sizing: border-box;
          font-family: Arial, Helvetica, sans-serif; color: #000;
          border: 1px solid #cbd5e1; display: flex; flex-direction: column;
        }
        .mtr-sheet-box {
          border: 1.5px solid #000; width: 100%; flex: 1; box-sizing: border-box;
          display: flex; flex-direction: column;
        }

        /* Header row */
        .mtr-top-header {
          display: flex; align-items: stretch; border-bottom: 1.5px solid #000;
        }
        .mtr-logo-cell {
          width: 18%; padding: 4px 8px; display: flex; align-items: center; justify-content: center;
          border-right: 1px solid #000;
        }
        .mtr-company-cell {
          width: 60%; padding: 8px 12px; text-align: center;
          display: flex; flex-direction: column; justify-content: center;
          border-right: 1px solid #000;
        }
        .mtr-tc-cell {
          width: 22%; padding: 8px 10px; display: flex; flex-direction: column;
          justify-content: center; font-size: 10px; font-weight: 700; line-height: 1.6;
        }

        .mtr-title-bar {
          text-align: center; font-size: 12px; font-weight: 800;
          text-decoration: underline; padding: 6px 0; border-bottom: 1px solid #000;
          letter-spacing: 0.5px;
        }

        /* Metadata lines */
        .mtr-meta-block {
          padding: 8px 10px; border-bottom: 1px solid #000; font-size: 9.5px; line-height: 1.75;
        }
        .mtr-meta-row { display: flex; }
        .mtr-meta-lbl { width: 175px; font-weight: 700; text-transform: uppercase; }
        .mtr-meta-sep { width: 14px; font-weight: 700; text-align: center; }
        .mtr-meta-txt { font-weight: 700; flex: 1; }

        .mtr-section-band {
          padding: 4px 10px; font-size: 9.5px; font-weight: 700;
          border-bottom: 1px solid #000; text-transform: uppercase;
        }

        /* Data tables */
        .mtr-table {
          width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 8px;
        }
        .mtr-table th, .mtr-table td {
          border: 1px solid #000; padding: 3px 2px; text-align: center; vertical-align: middle;
          word-wrap: break-word; overflow-wrap: break-word;
        }
        .mtr-table th { font-weight: 700; background: #fff; line-height: 1.2; }
        .mtr-table td { font-weight: 700; line-height: 1.25; }

        /* Footer row */
        .mtr-footer-bar {
          margin-top: auto;
          display: flex; justify-content: space-between; align-items: flex-end;
          padding: 20px 12px 6px; font-size: 9px; font-weight: 700;
        }

        @media print {
          body * { visibility: hidden; }
          .no-print { display: none !important; }
          .mtr-print-target, .mtr-print-target * { visibility: visible; }
          .mtr-paper-container { background: transparent; padding: 0; }
          .mtr-print-target {
            position: absolute; left: 0; top: 0; width: 100%; height: 200mm; min-height: 200mm;
            padding: 0; border: none; box-shadow: none;
          }
          @page {
            size: A4 landscape;
            margin: 4mm;
          }
        }
      `}</style>

      {/* Non-printing Breadcrumb & Header */}
      <div className="breadcrumb no-print">
        <span className="breadcrumb-item">Home</span>
        <span className="breadcrumb-item">Reports</span>
        <span className="breadcrumb-item active">Material Test Report</span>
      </div>

      <div className="page-header no-print">
        <div>
          <h1 className="page-title">Material Test Report (MTR)</h1>
          <p className="page-subtitle">QF/08/FYQ-21 — Auto-populates from database with full manual editing</p>
        </div>
      </div>

      {/* Search / Load Card */}
      <div className="mtr-search-card no-print">
        <form onSubmit={handleFetchData}>
          <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div style={{ minWidth: '220px', flex: 1.5 }}>
              <label className="form-label" style={{ fontWeight: 700 }}>Part Name</label>
              <PartNameSelect value={partName} onChange={setPartName} />
            </div>
            <div style={{ minWidth: '180px', flex: 1 }}>
              <label className="form-label" style={{ fontWeight: 700 }}>Date Code</label>
              <input
                type="text"
                className="form-control"
                value={dateCode}
                onChange={(e) => setDateCode(e.target.value)}
                placeholder="e.g. 6K09"
                required
              />
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="submit" className="btn btn-primary" style={{ height: '38px' }} disabled={loading}>
                {loading ? 'Loading...' : 'Load Data from DB'}
              </button>
              <button type="button" className="btn btn-secondary" style={{ height: '38px' }} onClick={handleOpenManual}>
                Manual / Blank Form
              </button>
            </div>
          </div>
        </form>
      </div>

      {loading && <div className="no-print" style={{ padding: '40px 0', textAlign: 'center' }}><Skeleton height="400px" /></div>}

      {/* Editable Form (ALL fields editable) */}
      {showReport && (
        <div className="mtr-editor-section no-print">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 className="card-title" style={{ margin: 0 }}>Edit &amp; Verify Material Test Report Values</h3>
              <p className="text-muted" style={{ fontSize: '12px', margin: '4px 0 0' }}>
                Values found in the database are pre-filled. You can edit any field or manually enter missing values.
              </p>
            </div>
            <button type="button" className="btn btn-primary" style={{ background: '#059669', border: 'none' }} onClick={handlePrint}>
              Print / Save PDF (Landscape)
            </button>
          </div>

          <form onSubmit={(e) => e.preventDefault()}>
            {/* Header Info */}
            <div className="mtr-editor-title" style={{ borderLeft: '4px solid #0f172a' }}>Header &amp; Certificate Details</div>
            <div className="mtr-grid-inputs">
              <div>
                <label className="form-label">TC NO</label>
                <input type="text" name="tcNo" value={formData.tcNo} onChange={handleInputChange} className="form-control" />
              </div>
              <div>
                <label className="form-label">Issue Date</label>
                <input type="text" name="issueDate" value={formData.issueDate} onChange={handleInputChange} className="form-control" placeholder="DD.MM.YYYY" />
              </div>
              <div>
                <label className="form-label">Date Code</label>
                <input type="text" name="dateCodeText" value={formData.dateCodeText} onChange={handleInputChange} className="form-control" />
              </div>
              <div>
                <label className="form-label">Customer</label>
                <input type="text" name="customer" value={formData.customer} onChange={handleInputChange} className="form-control" />
              </div>
              <div>
                <label className="form-label">Part Name</label>
                <input type="text" name="partNameText" value={formData.partNameText} onChange={handleInputChange} className="form-control" />
              </div>
              <div>
                <label className="form-label">Part Number</label>
                <input type="text" name="partNo" value={formData.partNo} onChange={handleInputChange} className="form-control" />
              </div>
              <div>
                <label className="form-label">Rev / Date</label>
                <input type="text" name="revDate" value={formData.revDate} onChange={handleInputChange} className="form-control" placeholder="- /25.05.16" />
              </div>
              <div>
                <label className="form-label">Material Specification</label>
                <input type="text" name="materialSpec" value={formData.materialSpec} onChange={handleInputChange} className="form-control" placeholder="FCD 500L (SES N 3122)" />
              </div>
            </div>

            {/* SPECIFICATION */}
            <div className="mtr-editor-title" style={{ borderLeft: '4px solid #3b82f6' }}>Specification Row (Customer Specification)</div>
            <div className="mtr-grid-inputs">
              <div><label className="form-label">Spec C %</label><input type="text" name="specC" value={formData.specC} onChange={handleInputChange} className="form-control" /></div>
              <div><label className="form-label">Spec Si %</label><input type="text" name="specSi" value={formData.specSi} onChange={handleInputChange} className="form-control" /></div>
              <div><label className="form-label">Spec Mn %</label><input type="text" name="specMn" value={formData.specMn} onChange={handleInputChange} className="form-control" /></div>
              <div><label className="form-label">Spec S %</label><input type="text" name="specS" value={formData.specS} onChange={handleInputChange} className="form-control" /></div>
              <div><label className="form-label">Spec Cu %</label><input type="text" name="specCu" value={formData.specCu} onChange={handleInputChange} className="form-control" /></div>
              <div><label className="form-label">Spec Sn %</label><input type="text" name="specSn" value={formData.specSn} onChange={handleInputChange} className="form-control" /></div>
              <div><label className="form-label">Spec Mg %</label><input type="text" name="specMg" value={formData.specMg} onChange={handleInputChange} className="form-control" /></div>
              <div><label className="form-label">Spec Spherodization %</label><input type="text" name="specNodularity" value={formData.specNodularity} onChange={handleInputChange} className="form-control" /></div>
              <div><label className="form-label">Spec Nodule Count</label><input type="text" name="specNoduleCount" value={formData.specNoduleCount} onChange={handleInputChange} className="form-control" /></div>
              <div><label className="form-label">Spec Pearlite %</label><input type="text" name="specPearlite" value={formData.specPearlite} onChange={handleInputChange} className="form-control" /></div>
              <div><label className="form-label">Spec Impurities</label><input type="text" name="specImpurities" value={formData.specImpurities} onChange={handleInputChange} className="form-control" /></div>
              <div><label className="form-label">Spec Surface Hardness (HB)</label><input type="text" name="specSurfaceHardness" value={formData.specSurfaceHardness} onChange={handleInputChange} className="form-control" placeholder="e.g. 164 - 188" /></div>
              <div><label className="form-label">Spec Cut Section Hardness (HRB)</label><input type="text" name="specCutHardness" value={formData.specCutHardness} onChange={handleInputChange} className="form-control" placeholder="e.g. 85 - 91" /></div>
              <div><label className="form-label">Spec T.Strength (Mpa)</label><input type="text" name="specTensile" value={formData.specTensile} onChange={handleInputChange} className="form-control" /></div>
              <div><label className="form-label">Spec 0.2% Proof Stress</label><input type="text" name="specYield02" value={formData.specYield02} onChange={handleInputChange} className="form-control" /></div>
              <div><label className="form-label">Spec 0.5% Proof Stress</label><input type="text" name="specYield05" value={formData.specYield05} onChange={handleInputChange} className="form-control" /></div>
              <div><label className="form-label">Spec % Elongation</label><input type="text" name="specElongation" value={formData.specElongation} onChange={handleInputChange} className="form-control" /></div>
              <div><label className="form-label">Spec Impact Un-notched</label><input type="text" name="specImpactUnnotch" value={formData.specImpactUnnotch} onChange={handleInputChange} className="form-control" /></div>
              <div><label className="form-label">Spec Impact U-notched</label><input type="text" name="specImpactUnotch" value={formData.specImpactUnotch} onChange={handleInputChange} className="form-control" /></div>
              <div><label className="form-label">Spec X-Ray Radioscopy</label><input type="text" name="specXray" value={formData.specXray} onChange={handleInputChange} className="form-control" /></div>
              <div><label className="form-label">Spec Magnetic Particle</label><input type="text" name="specMpi" value={formData.specMpi} onChange={handleInputChange} className="form-control" /></div>
              <div><label className="form-label">Spec Remarks</label><input type="text" name="specRemarks" value={formData.specRemarks} onChange={handleInputChange} className="form-control" /></div>
            </div>

            {/* OBSERVED CHEMICAL */}
            <div className="mtr-editor-title" style={{ borderLeft: '4px solid #10b981' }}>Observed Values — Chemical Composition % (Min / Max)</div>
            <div className="mtr-grid-inputs">
              {[
                { label: 'C %', minK: 'obsMinC', maxK: 'obsMaxC' },
                { label: 'Si %', minK: 'obsMinSi', maxK: 'obsMaxSi' },
                { label: 'Mn %', minK: 'obsMinMn', maxK: 'obsMaxMn' },
                { label: 'S %', minK: 'obsMinS', maxK: 'obsMaxS' },
                { label: 'Cu %', minK: 'obsMinCu', maxK: 'obsMaxCu' },
                { label: 'Sn %', minK: 'obsMinSn', maxK: 'obsMaxSn' },
                { label: 'Mg %', minK: 'obsMinMg', maxK: 'obsMaxMg' },
              ].map((item) => (
                <div key={item.label}>
                  <label className="form-label">{item.label}</label>
                  <div className="mtr-pair-inputs">
                    <input type="text" name={item.minK} value={formData[item.minK]} onChange={handleInputChange} className="form-control" placeholder="Min" />
                    <input type="text" name={item.maxK} value={formData[item.maxK]} onChange={handleInputChange} className="form-control" placeholder="Max" />
                  </div>
                </div>
              ))}
            </div>

            {/* OBSERVED MICRO STRUCTURE */}
            <div className="mtr-editor-title" style={{ borderLeft: '4px solid #10b981' }}>Observed Values — Micro Structure</div>
            <div className="mtr-grid-inputs">
              <div>
                <label className="form-label">Graphite Spherodization %</label>
                <input type="text" name="obsNodularity" value={formData.obsNodularity} onChange={handleInputChange} className="form-control" />
              </div>
              <div>
                <label className="form-label">Nodule Count pcs/mm²</label>
                <div className="mtr-pair-inputs">
                  <input type="text" name="obsMinNoduleCount" value={formData.obsMinNoduleCount} onChange={handleInputChange} className="form-control" placeholder="Min" />
                  <input type="text" name="obsMaxNoduleCount" value={formData.obsMaxNoduleCount} onChange={handleInputChange} className="form-control" placeholder="Max" />
                </div>
              </div>
              <div>
                <label className="form-label">Pearlite Area Ratio %</label>
                <div className="mtr-pair-inputs">
                  <input type="text" name="obsMinPearlite" value={formData.obsMinPearlite} onChange={handleInputChange} className="form-control" placeholder="Min" />
                  <input type="text" name="obsMaxPearlite" value={formData.obsMaxPearlite} onChange={handleInputChange} className="form-control" placeholder="Max" />
                </div>
              </div>
              <div>
                <label className="form-label">Impurities</label>
                <input type="text" name="obsImpurities" value={formData.obsImpurities} onChange={handleInputChange} className="form-control" />
              </div>
            </div>

            {/* OBSERVED MECHANICAL & NDT */}
            <div className="mtr-editor-title" style={{ borderLeft: '4px solid #10b981' }}>Observed Values — Mechanical Properties &amp; NDT</div>
            <div className="mtr-grid-inputs">
              {[
                { label: 'Surface Hardness (HB)', minK: 'obsMinSurfaceHardness', maxK: 'obsMaxSurfaceHardness' },
                { label: 'Cut Section Hardness (HRB)', minK: 'obsMinCutHardness', maxK: 'obsMaxCutHardness' },
                { label: 'T.Strength (Mpa)', minK: 'obsMinTensile', maxK: 'obsMaxTensile' },
                { label: '0.2% Proof Stress (Mpa)', minK: 'obsMinYield02', maxK: 'obsMaxYield02' },
                { label: '0.5% Proof Stress (Mpa)', minK: 'obsMinYield05', maxK: 'obsMaxYield05' },
                { label: '% Elongation', minK: 'obsMinElongation', maxK: 'obsMaxElongation' },
                { label: 'Charpy Un-notched (J/cm²)', minK: 'obsMinImpactUnnotch', maxK: 'obsMaxImpactUnnotch' },
                { label: "Charpy 'U' notched (J/cm²)", minK: 'obsMinImpactUnotch', maxK: 'obsMaxImpactUnotch' },
              ].map((item) => (
                <div key={item.label}>
                  <label className="form-label">{item.label}</label>
                  <div className="mtr-pair-inputs">
                    <input type="text" name={item.minK} value={formData[item.minK]} onChange={handleInputChange} className="form-control" placeholder="Min" />
                    <input type="text" name={item.maxK} value={formData[item.maxK]} onChange={handleInputChange} className="form-control" placeholder="Max" />
                  </div>
                </div>
              ))}
              <div>
                <label className="form-label">X-Ray Radioscopy</label>
                <input type="text" name="obsXray" value={formData.obsXray} onChange={handleInputChange} className="form-control" />
              </div>
              <div>
                <label className="form-label">Magnetic Particle Inspection</label>
                <input type="text" name="obsMpi" value={formData.obsMpi} onChange={handleInputChange} className="form-control" />
              </div>
              <div>
                <label className="form-label">Remarks</label>
                <input type="text" name="obsRemarks" value={formData.obsRemarks} onChange={handleInputChange} className="form-control" />
              </div>
            </div>

            <div className="mtr-actions">
              <button type="button" className="btn btn-primary" style={{ background: '#059669', border: 'none' }} onClick={handlePrint}>
                Generate &amp; Print Report (Landscape)
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Printable Landscape Sheet — Exact QF/08/FYQ-21 Format */}
      {showReport && (
        <div className="mtr-paper-container">
          <div className="mtr-paper mtr-print-target">
            <div className="mtr-sheet-box">
              {/* Top Header */}
              <div className="mtr-top-header">
                <div className="mtr-logo-cell">
                  <img
                    src={processedLogo || sakthiAutoLogo}
                    alt="Sakthi Auto"
                    style={{ width: '100%', maxHeight: '60px', height: 'auto', objectFit: 'contain' }}
                  />
                </div>
                <div className="mtr-company-cell">
                  <div style={{ fontSize: '20px', fontWeight: '800', letterSpacing: '0.4px' }}>
                    SAKTHI AUTO COMPONENT LIMITED
                  </div>
                  <div style={{ fontSize: '9px', fontWeight: '700', marginTop: '2px' }}>
                    MUKASI PALLAGOUNDENPALAYAM,<br />
                    UTHUKKULI(T.K),TIRUPPUR-638056,TAMILNADU
                  </div>
                </div>
                <div className="mtr-tc-cell">
                  <div>TC NO:{formData.tcNo}</div>
                  <div>ISSUE DATE : {formData.issueDate}</div>
                </div>
              </div>

              {/* Report Title */}
              <div className="mtr-title-bar">MATERIAL TEST REPORT</div>

              {/* Metadata Block */}
              <div className="mtr-meta-block">
                <div className="mtr-meta-row">
                  <div className="mtr-meta-lbl">CUSTOMER</div>
                  <div className="mtr-meta-sep">:</div>
                  <div className="mtr-meta-txt">{valOrDash(formData.customer)}</div>
                </div>
                <div className="mtr-meta-row">
                  <div className="mtr-meta-lbl">PART NAME</div>
                  <div className="mtr-meta-sep">:</div>
                  <div className="mtr-meta-txt">{valOrDash(formData.partNameText)}</div>
                </div>
                <div className="mtr-meta-row">
                  <div className="mtr-meta-lbl">PART NUMBER</div>
                  <div className="mtr-meta-sep">:</div>
                  <div className="mtr-meta-txt">{valOrDash(formData.partNo)}</div>
                </div>
                <div className="mtr-meta-row">
                  <div className="mtr-meta-lbl">REV/DATE</div>
                  <div className="mtr-meta-sep">:</div>
                  <div className="mtr-meta-txt">{valOrDash(formData.revDate)}</div>
                </div>
                <div className="mtr-meta-row">
                  <div className="mtr-meta-lbl">MATERIAL SPECIFICATION</div>
                  <div className="mtr-meta-sep">:</div>
                  <div className="mtr-meta-txt">{valOrDash(formData.materialSpec)}</div>
                </div>
              </div>

              {/* SPECIFICATION Section */}
              <div className="mtr-section-band">SPECIFICATION:</div>
              <table className="mtr-table">
                <colgroup>
                  <col style={{ width: '3.6%' }} />
                  <col style={{ width: '2.9%' }} />
                  <col style={{ width: '3.2%' }} />
                  <col style={{ width: '3.2%' }} />
                  <col style={{ width: '3.2%' }} />
                  <col style={{ width: '3.2%' }} />
                  <col style={{ width: '3.2%' }} />
                  <col style={{ width: '3.2%' }} />
                  <col style={{ width: '3.2%' }} />
                  <col style={{ width: '5.5%' }} />
                  <col style={{ width: '4.8%' }} />
                  <col style={{ width: '4.5%' }} />
                  <col style={{ width: '4.8%' }} />
                  <col style={{ width: '4.3%' }} />
                  <col style={{ width: '4.5%' }} />
                  <col style={{ width: '4.5%' }} />
                  <col style={{ width: '4.5%' }} />
                  <col style={{ width: '4.5%' }} />
                  <col style={{ width: '4.0%' }} />
                  <col style={{ width: '5.5%' }} />
                  <col style={{ width: '5.5%' }} />
                  <col style={{ width: '6.0%' }} />
                  <col style={{ width: '5.0%' }} />
                  <col style={{ width: '3.2%' }} />
                </colgroup>
                <thead>
                  <tr>
                    <th colSpan="2" rowSpan="2">Customer<br />Specification</th>
                    <th colSpan="7">Chemical Composition %</th>
                    <th colSpan="4">Micro Structure</th>
                    <th colSpan="8">Mechanical properties</th>
                    <th colSpan="2">NDT</th>
                    <th rowSpan="2">Remarks</th>
                  </tr>
                  <tr>
                    <th>C %</th>
                    <th>Si%</th>
                    <th>Mn%</th>
                    <th>S%</th>
                    <th>Cu%</th>
                    <th>Sn%</th>
                    <th>Mg%</th>
                    <th>Ratio of graphite spherodization %</th>
                    <th>Nodule count of graphite pcs/mm²</th>
                    <th>Area ratio of pearlite %</th>
                    <th>Impurities</th>
                    <th>Surface Hardness (HB)</th>
                    <th>Cut section hardness (HRB)</th>
                    <th>T.Strength Mpa</th>
                    <th>0.2% Proof stress (Mpa)</th>
                    <th>0.5% Proof stress (Mpa)</th>
                    <th>% Elongation</th>
                    <th>Charpy Impact value Un notched at RoomTemp. J/cm²</th>
                    <th>Charpy Impact value &apos;U&apos; notched at -30±1°C Temp. J/cm²</th>
                    <th>X-Ray Radioscopy (Internal Defect Criteria)</th>
                    <th>Magnetic Particle Inspection</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td colSpan="2" style={{ height: '38px' }}></td>
                    <td>{valOrDash(formData.specC)}</td>
                    <td>{valOrDash(formData.specSi)}</td>
                    <td>{valOrDash(formData.specMn)}</td>
                    <td>{valOrDash(formData.specS)}</td>
                    <td>{valOrDash(formData.specCu)}</td>
                    <td>{valOrDash(formData.specSn)}</td>
                    <td>{valOrDash(formData.specMg)}</td>
                    <td>{valOrDash(formData.specNodularity)}</td>
                    <td>{valOrDash(formData.specNoduleCount)}</td>
                    <td>{valOrDash(formData.specPearlite)}</td>
                    <td>{valOrDash(formData.specImpurities)}</td>
                    <td>{valOrDash(formData.specSurfaceHardness)}</td>
                    <td>{valOrDash(formData.specCutHardness)}</td>
                    <td>{valOrDash(formData.specTensile)}</td>
                    <td>{valOrDash(formData.specYield02)}</td>
                    <td>{valOrDash(formData.specYield05)}</td>
                    <td>{valOrDash(formData.specElongation)}</td>
                    <td>{valOrDash(formData.specImpactUnnotch)}</td>
                    <td>{valOrDash(formData.specImpactUnotch)}</td>
                    <td>{valOrDash(formData.specXray)}</td>
                    <td>{valOrDash(formData.specMpi)}</td>
                    <td>{valOrDash(formData.specRemarks)}</td>
                  </tr>
                </tbody>
              </table>

              {/* OBSERVED VALUE Section */}
              <div className="mtr-section-band" style={{ borderTop: 'none' }}>OBSERVED VALUE :</div>
              <table className="mtr-table">
                <colgroup>
                  <col style={{ width: '3.6%' }} />
                  <col style={{ width: '2.9%' }} />
                  <col style={{ width: '3.2%' }} />
                  <col style={{ width: '3.2%' }} />
                  <col style={{ width: '3.2%' }} />
                  <col style={{ width: '3.2%' }} />
                  <col style={{ width: '3.2%' }} />
                  <col style={{ width: '3.2%' }} />
                  <col style={{ width: '3.2%' }} />
                  <col style={{ width: '5.5%' }} />
                  <col style={{ width: '4.8%' }} />
                  <col style={{ width: '4.5%' }} />
                  <col style={{ width: '4.8%' }} />
                  <col style={{ width: '4.3%' }} />
                  <col style={{ width: '4.5%' }} />
                  <col style={{ width: '4.5%' }} />
                  <col style={{ width: '4.5%' }} />
                  <col style={{ width: '4.5%' }} />
                  <col style={{ width: '4.0%' }} />
                  <col style={{ width: '5.5%' }} />
                  <col style={{ width: '5.5%' }} />
                  <col style={{ width: '6.0%' }} />
                  <col style={{ width: '5.0%' }} />
                  <col style={{ width: '3.2%' }} />
                </colgroup>
                <thead>
                  <tr>
                    <th colSpan="2" rowSpan="2">Date Code</th>
                    <th colSpan="7">Chemical Composition %</th>
                    <th colSpan="4">Micro Structure</th>
                    <th colSpan="8">Mechanical properties</th>
                    <th colSpan="2">NDT</th>
                    <th rowSpan="2">Remarks</th>
                  </tr>
                  <tr>
                    <th>C %</th>
                    <th>Si%</th>
                    <th>Mn%</th>
                    <th>S%</th>
                    <th>Cu%</th>
                    <th>Sn%</th>
                    <th>Mg%</th>
                    <th>Ratio of graphite spherodization %</th>
                    <th>Nodule count of graphite pcs/mm²</th>
                    <th>Area ratio of pearlite %</th>
                    <th>Impurities</th>
                    <th>Surface Hardness (HB)</th>
                    <th>Cut section hardness (HRB)</th>
                    <th>T.Strength Mpa</th>
                    <th>0.2% Proof stress (Mpa)</th>
                    <th>0.5% Proof stress (Mpa)</th>
                    <th>% Elongation</th>
                    <th>Charpy Impact value Un notched at RoomTemp. J/cm²</th>
                    <th>Charpy Impact value &apos;U&apos; notched at -30±1°C Temp. J/cm²</th>
                    <th>X-Ray Radioscopy (Internal Defect Criteria)</th>
                    <th>Magnetic Particle Inspection</th>
                  </tr>
                </thead>
                <tbody>
                  {/* Min Row */}
                  <tr>
                    <td rowSpan="2">{valOrDash(formData.dateCodeText)}</td>
                    <td style={{ height: '24px' }}>Min</td>
                    <td>{valOrDash(formData.obsMinC)}</td>
                    <td>{valOrDash(formData.obsMinSi)}</td>
                    <td>{valOrDash(formData.obsMinMn)}</td>
                    <td>{valOrDash(formData.obsMinS)}</td>
                    <td>{valOrDash(formData.obsMinCu)}</td>
                    <td>{valOrDash(formData.obsMinSn)}</td>
                    <td>{valOrDash(formData.obsMinMg)}</td>
                    <td rowSpan="2">{valOrDash(formData.obsNodularity)}</td>
                    <td>{valOrDash(formData.obsMinNoduleCount)}</td>
                    <td>{valOrDash(formData.obsMinPearlite)}</td>
                    <td rowSpan="2">{valOrDash(formData.obsImpurities)}</td>
                    <td>{valOrDash(formData.obsMinSurfaceHardness)}</td>
                    <td>{valOrDash(formData.obsMinCutHardness)}</td>
                    <td>{valOrDash(formData.obsMinTensile)}</td>
                    <td>{valOrDash(formData.obsMinYield02)}</td>
                    <td>{valOrDash(formData.obsMinYield05)}</td>
                    <td>{valOrDash(formData.obsMinElongation)}</td>
                    <td>{valOrDash(formData.obsMinImpactUnnotch)}</td>
                    <td>{valOrDash(formData.obsMinImpactUnotch)}</td>
                    <td rowSpan="2">{valOrDash(formData.obsXray)}</td>
                    <td rowSpan="2">{valOrDash(formData.obsMpi)}</td>
                    <td rowSpan="2">{valOrDash(formData.obsRemarks)}</td>
                  </tr>
                  {/* Max Row */}
                  <tr>
                    <td style={{ height: '24px' }}>Max</td>
                    <td>{valOrDash(formData.obsMaxC)}</td>
                    <td>{valOrDash(formData.obsMaxSi)}</td>
                    <td>{valOrDash(formData.obsMaxMn)}</td>
                    <td>{valOrDash(formData.obsMaxS)}</td>
                    <td>{valOrDash(formData.obsMaxCu)}</td>
                    <td>{valOrDash(formData.obsMaxSn)}</td>
                    <td>{valOrDash(formData.obsMaxMg)}</td>
                    <td>{valOrDash(formData.obsMaxNoduleCount)}</td>
                    <td>{valOrDash(formData.obsMaxPearlite)}</td>
                    <td>{valOrDash(formData.obsMaxSurfaceHardness)}</td>
                    <td>{valOrDash(formData.obsMaxCutHardness)}</td>
                    <td>{valOrDash(formData.obsMaxTensile)}</td>
                    <td>{valOrDash(formData.obsMaxYield02)}</td>
                    <td>{valOrDash(formData.obsMaxYield05)}</td>
                    <td>{valOrDash(formData.obsMaxElongation)}</td>
                    <td>{valOrDash(formData.obsMaxImpactUnnotch)}</td>
                    <td>{valOrDash(formData.obsMaxImpactUnotch)}</td>
                  </tr>
                </tbody>
              </table>

              {/* Footer */}
              <div className="mtr-footer-bar">
                <div>QF/08/FYQ-21, Rev.No.: 01 dt 01.10.2024</div>
                <div>CHECKED BY</div>
                <div>APPROVED BY</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default MaterialTestReport;
