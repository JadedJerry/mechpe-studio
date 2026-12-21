import type { DiagramKind } from '../../problems/types';

interface EngineeringDiagramProps {
  kind: DiagramKind;
  params: Record<string, string | number>;
  title: string;
}

export function EngineeringDiagram({ kind, params, title }: EngineeringDiagramProps) {
  const s = (key: string, fallback = '') => String(params[key] ?? fallback);

  return (
    <figure className="diagram-frame" aria-label={`${title} engineering schematic`}>
      <svg
        viewBox="0 0 360 148"
        className="diagram-svg"
        role="img"
        aria-labelledby="diag-title"
      >
        <title id="diag-title">{title} schematic</title>
        <defs>
          <marker
            id="arrow-accent"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-accent)" />
          </marker>
          <marker
            id="arrow-primary"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-primary)" />
          </marker>
        </defs>

        {kind === 'eccentric-bracket' && (
          <g>
            <rect x="44" y="42" width="110" height="64" rx="2" className="diag-fill" />
            <line x1="36" y1="74" x2="180" y2="74" className="diag-centerline" />
            <line x1="154" y1="54" x2="226" y2="54" className="diag-accent-line" markerEnd="url(#arrow-accent)" />
            <text x="234" y="58" className="diag-label-accent">{s('F_load')}</text>
            <line x1="172" y1="54" x2="172" y2="74" className="diag-dim" />
            <text x="180" y="69" className="diag-label">e = {s('e_ecc')}</text>
            <text x="99" y="124" textAnchor="middle" className="diag-label">b = {s('b_w')} · h = {s('h_d')}</text>
          </g>
        )}

        {kind === 'column-buckling' && (
          <g>
            <rect x="148" y="24" width="64" height="10" className="diag-hatch" />
            <rect x="148" y="114" width="64" height="10" className="diag-hatch" />
            <path d="M180 34 Q 204 74 180 114" className="diag-dashed" />
            <line x1="180" y1="34" x2="180" y2="114" className="diag-steel" strokeWidth="8" />
            <line x1="180" y1="6" x2="180" y2="23" className="diag-accent-line" markerEnd="url(#arrow-accent)" />
            <text x="192" y="16" className="diag-label-accent">P_cr</text>
            <text x="96" y="70" textAnchor="end" className="diag-label">L = {s('L_ft')}</text>
            <text x="96" y="88" textAnchor="end" className="diag-label">{s('K_eff')}</text>
            <text x="218" y="78" className="diag-label">d = {s('D_col')}</text>
          </g>
        )}

        {kind === 'power-shaft' && (
          <g>
            <rect x="52" y="54" width="240" height="40" rx="6" className="diag-fill" />
            <ellipse cx="52" cy="74" rx="10" ry="20" className="diag-fill-strong" />
            <ellipse cx="292" cy="74" rx="10" ry="20" className="diag-fill" />
            <line x1="32" y1="74" x2="322" y2="74" className="diag-centerline" />
            <path d="M128 40 A 18 34 0 0 1 128 108" className="diag-accent-line" fill="none" markerEnd="url(#arrow-accent)" />
            <text x="176" y="34" textAnchor="middle" className="diag-label-accent">{s('P_hp')} @ {s('N_rpm')}</text>
            <text x="176" y="122" textAnchor="middle" className="diag-label">d = {s('D_sh')}</text>
          </g>
        )}

        {kind === 'bolted-joint' && (
          <g>
            <rect x="64" y="32" width="110" height="84" rx="4" className="diag-fill" />
            <circle cx="94" cy="56" r="8" className="diag-bolt" />
            <circle cx="144" cy="56" r="8" className="diag-bolt-crit" />
            <circle cx="94" cy="92" r="8" className="diag-bolt" />
            <circle cx="144" cy="92" r="8" className="diag-bolt-crit" />
            <line x1="119" y1="74" x2="262" y2="74" className="diag-centerline" />
            <line x1="256" y1="74" x2="256" y2="122" className="diag-accent-line" markerEnd="url(#arrow-accent)" />
            <text x="266" y="102" className="diag-label-accent">{s('F_load')}</text>
            <text x="188" y="64" textAnchor="middle" className="diag-label">e = {s('e_arm')}</text>
            <text x="119" y="134" textAnchor="middle" className="diag-label">{s('s_pitch')} × {s('s_pitch')} · d={s('d_bolt')}</text>
          </g>
        )}

        {kind === 'pressure-vessel' && (
          <g>
            <rect x="56" y="38" width="248" height="72" rx="34" className="diag-fill" />
            <rect x="66" y="48" width="228" height="52" rx="24" className="diag-inner" />
            <line x1="180" y1="74" x2="180" y2="50" className="diag-accent-line" markerEnd="url(#arrow-accent)" />
            <line x1="180" y1="74" x2="180" y2="98" className="diag-accent-line" markerEnd="url(#arrow-accent)" />
            <line x1="180" y1="74" x2="215" y2="74" className="diag-accent-line" markerEnd="url(#arrow-accent)" />
            <text x="180" y="28" textAnchor="middle" className="diag-label-accent">p = {s('P_int')}</text>
            <text x="180" y="130" textAnchor="middle" className="diag-label">ID = {s('D_in')} · t = {s('t_wall')}</text>
          </g>
        )}

        {kind === 'helical-spring' && (
          <g>
            <rect x="130" y="114" width="100" height="8" className="diag-hatch" />
            <path d="M142 36 L218 48 L142 60 L218 72 L142 84 L218 96 L142 108 L218 114" fill="none" className="diag-steel" strokeWidth="5" strokeLinejoin="round" />
            <line x1="180" y1="10" x2="180" y2="33" className="diag-accent-line" markerEnd="url(#arrow-accent)" />
            <text x="192" y="24" className="diag-label-accent">{s('F_load')}</text>
            <text x="234" y="68" className="diag-label">D = {s('D_mean')}</text>
            <text x="234" y="88" className="diag-label">d = {s('d_wire')}</text>
            <text x="234" y="108" className="diag-label">N_a = {s('N_a')}</text>
          </g>
        )}

        {kind === 'gear-train' && (
          <g>
            <circle cx="88" cy="74" r="22" className="diag-fill-strong" />
            <circle cx="152" cy="74" r="42" className="diag-fill" />
            <circle cx="152" cy="74" r="18" className="diag-fill-strong" />
            <circle cx="222" cy="74" r="50" className="diag-fill" />
            <text x="88" y="78" textAnchor="middle" className="diag-label-sm">{s('N2')}T</text>
            <text x="152" y="130" textAnchor="middle" className="diag-label-sm">{s('N3')}T / {s('N4')}T</text>
            <text x="222" y="78" textAnchor="middle" className="diag-label-sm">{s('N5')}T</text>
            <text x="88" y="34" textAnchor="middle" className="diag-label-accent">{s('T_in')}</text>
            <text x="294" y="78" className="diag-label">→ T_out</text>
          </g>
        )}

        {kind === 'sdof-mass' && (
          <g>
            <rect x="108" y="34" width="144" height="44" rx="4" className="diag-fill-strong" />
            <text x="180" y="60" textAnchor="middle" className="diag-label-strong">m = {s('m_body')}</text>
            <path d="M132 78 L142 84 L122 92 L142 100 L122 108 L132 114" fill="none" className="diag-steel" strokeWidth="3" />
            <path d="M228 78 L238 84 L218 92 L238 100 L218 108 L228 114" fill="none" className="diag-steel" strokeWidth="3" />
            <rect x="96" y="114" width="168" height="10" className="diag-hatch" />
            <text x="180" y="102" textAnchor="middle" className="diag-label">{s('n_iso')}× {s('k_iso')}</text>
          </g>
        )}

        {kind === 'pipe-friction' && (
          <g>
            <rect x="44" y="54" width="272" height="36" className="diag-fill" />
            <line x1="64" y1="72" x2="170" y2="72" className="diag-accent-line" markerEnd="url(#arrow-accent)" />
            <line x1="200" y1="72" x2="294" y2="72" className="diag-accent-line" markerEnd="url(#arrow-accent)" />
            <text x="180" y="40" textAnchor="middle" className="diag-label-accent">Q = {s('Q_gpm')} · f = {s('f_darcy')}</text>
            <text x="180" y="116" textAnchor="middle" className="diag-label">L = {s('L_ft')} · ID = {s('D_in')}</text>
          </g>
        )}

        {kind === 'pump-loop' && (
          <g>
            <circle cx="116" cy="78" r="24" className="diag-fill-strong" />
            <polygon points="108,66 130,78 108,90" fill="var(--color-primary)" />
            <line x1="42" y1="78" x2="92" y2="78" className="diag-steel" strokeWidth="4" markerEnd="url(#arrow-primary)" />
            <path d="M140 78 L250 78 L250 40 L312 40" fill="none" className="diag-steel" strokeWidth="4" markerEnd="url(#arrow-accent)" />
            <text x="116" y="122" textAnchor="middle" className="diag-label">{s('N1')} → {s('N2')}</text>
            <text x="200" y="64" textAnchor="middle" className="diag-label-accent">{s('Q_gpm')}</text>
            <text x="280" y="28" textAnchor="middle" className="diag-label">H = {s('H_ft')}</text>
          </g>
        )}

        {kind === 'composite-wall' && (
          <g>
            <rect x="112" y="26" width="66" height="96" className="diag-fill-strong" />
            <rect x="178" y="26" width="54" height="96" className="diag-inner" />
            <text x="64" y="72" textAnchor="middle" className="diag-label-accent">{s('T_in')}</text>
            <text x="292" y="72" textAnchor="middle" className="diag-label">{s('T_out')}</text>
            <text x="145" y="138" textAnchor="middle" className="diag-label-sm">L₁ {s('L1')}</text>
            <text x="205" y="138" textAnchor="middle" className="diag-label-sm">L₂ {s('L2')}</text>
            <line x1="88" y1="54" x2="262" y2="54" className="diag-accent-line" markerEnd="url(#arrow-accent)" />
          </g>
        )}

        {kind === 'heat-exchanger' && (
          <g>
            <rect x="76" y="34" width="208" height="80" rx="8" className="diag-fill" />
            <line x1="36" y1="54" x2="322" y2="54" className="diag-accent-line" markerEnd="url(#arrow-accent)" />
            <line x1="322" y1="94" x2="36" y2="94" className="diag-steel" strokeWidth="3" markerEnd="url(#arrow-primary)" />
            <text x="60" y="46" className="diag-label-accent">{s('T_hi')}</text>
            <text x="296" y="46" className="diag-label-accent">{s('T_ho')}</text>
            <text x="60" y="112" className="diag-label">{s('T_co')}</text>
            <text x="296" y="112" className="diag-label">{s('T_ci')}</text>
            <text x="180" y="78" textAnchor="middle" className="diag-label-strong">Counterflow · {s('Q')}</text>
          </g>
        )}

        {kind === 'turbine' && (
          <g>
            <polygon points="116,46 236,28 236,120 116,102" className="diag-fill-strong" />
            <line x1="50" y1="74" x2="114" y2="74" className="diag-accent-line" markerEnd="url(#arrow-accent)" />
            <line x1="238" y1="74" x2="300" y2="74" className="diag-steel" strokeWidth="3" markerEnd="url(#arrow-primary)" />
            <line x1="176" y1="36" x2="176" y2="12" className="diag-accent-line" markerEnd="url(#arrow-accent)" />
            <text x="66" y="62" className="diag-label-accent">h₁={s('h1')}</text>
            <text x="252" y="62" className="diag-label">h₂s={s('h2s')}</text>
            <text x="184" y="20" className="diag-label-strong">Ẇ_t · η={s('eta')}</text>
            <text x="176" y="138" textAnchor="middle" className="diag-label">ṁ = {s('m_dot')}</text>
          </g>
        )}

        {kind === 'rankine-cycle' && (
          <g>
            <rect x="64" y="34" width="90" height="30" rx="4" className="diag-fill-strong" />
            <rect x="206" y="34" width="90" height="30" rx="4" className="diag-fill" />
            <rect x="206" y="88" width="90" height="30" rx="4" className="diag-inner" />
            <circle cx="109" cy="103" r="16" className="diag-fill-strong" />
            <line x1="154" y1="49" x2="206" y2="49" className="diag-accent-line" markerEnd="url(#arrow-accent)" />
            <line x1="251" y1="64" x2="251" y2="88" className="diag-steel" strokeWidth="2.5" markerEnd="url(#arrow-primary)" />
            <line x1="206" y1="103" x2="125" y2="103" className="diag-steel" strokeWidth="2.5" markerEnd="url(#arrow-primary)" />
            <line x1="109" y1="87" x2="109" y2="64" className="diag-steel" strokeWidth="2.5" markerEnd="url(#arrow-primary)" />
            <text x="109" y="53" textAnchor="middle" className="diag-label-sm">Boiler</text>
            <text x="251" y="53" textAnchor="middle" className="diag-label-sm">Turbine</text>
            <text x="251" y="107" textAnchor="middle" className="diag-label-sm">Condenser</text>
            <text x="109" y="136" textAnchor="middle" className="diag-label-sm">h₁={s('h1')} → h₃={s('h3')} → h₄={s('h4')}</text>
          </g>
        )}

        {kind === 'duct-mach' && (
          <g>
            <rect x="44" y="48" width="248" height="52" className="diag-fill" />
            <line x1="68" y1="74" x2="230" y2="74" className="diag-accent-line" markerEnd="url(#arrow-accent)" />
            <circle cx="268" cy="74" r="6" fill="var(--color-accent)" />
            <text x="148" y="64" textAnchor="middle" className="diag-label-accent">V = {s('V_air')}</text>
            <text x="148" y="92" textAnchor="middle" className="diag-label">T = {s('T_stat')}</text>
            <text x="296" y="78" className="diag-label-strong">T₀ = ?</text>
          </g>
        )}

        {kind === 'cooling-tower' && (
          <g>
            <polygon points="122,32 238,32 216,110 144,110" className="diag-fill-strong" />
            <line x1="180" y1="30" x2="180" y2="10" className="diag-accent-line" markerEnd="url(#arrow-accent)" />
            <line x1="48" y1="48" x2="124" y2="48" className="diag-accent-line" markerEnd="url(#arrow-accent)" />
            <line x1="226" y1="98" x2="306" y2="98" className="diag-steel" strokeWidth="3" markerEnd="url(#arrow-primary)" />
            <text x="190" y="20" className="diag-label-accent">E (evap)</text>
            <text x="72" y="40" className="diag-label">{s('Q_circ')}</text>
            <text x="180" y="76" textAnchor="middle" className="diag-label-strong">ΔT={s('range')}</text>
            <text x="180" y="130" textAnchor="middle" className="diag-label">COC = {s('COC')} · Makeup M = E + B</text>
          </g>
        )}

        {kind === 'air-coil' && (
          <g>
            <rect x="44" y="44" width="272" height="58" className="diag-fill" />
            <rect x="166" y="44" width="28" height="58" className="diag-fill-strong" />
            <line x1="180" y1="48" x2="180" y2="98" className="diag-accent-line" />
            <line x1="58" y1="73" x2="152" y2="73" className="diag-steel" strokeWidth="3" markerEnd="url(#arrow-primary)" />
            <line x1="204" y1="73" x2="296" y2="73" className="diag-accent-line" markerEnd="url(#arrow-accent)" />
            <text x="104" y="64" textAnchor="middle" className="diag-label">{s('CFM')}</text>
            <text x="252" y="64" textAnchor="middle" className="diag-label-accent">ΔT = {s('dT')}</text>
            <text x="180" y="128" textAnchor="middle" className="diag-label">Δh / ρ: {s('dh')}</text>
          </g>
        )}

        {kind === 'mixing-box' && (
          <g>
            <rect x="136" y="38" width="90" height="72" rx="4" className="diag-fill-strong" />
            <line x1="46" y1="54" x2="132" y2="54" className="diag-accent-line" markerEnd="url(#arrow-accent)" />
            <line x1="46" y1="94" x2="132" y2="94" className="diag-steel" strokeWidth="3" markerEnd="url(#arrow-primary)" />
            <line x1="226" y1="74" x2="314" y2="74" className="diag-steel" strokeWidth="4" markerEnd="url(#arrow-primary)" />
            <text x="88" y="46" textAnchor="middle" className="diag-label-accent">OA {s('CFM_oa')} · {s('T_oa')}</text>
            <text x="88" y="114" textAnchor="middle" className="diag-label">RA {s('CFM_ra')} · {s('T_ra')}</text>
            <text x="276" y="64" textAnchor="middle" className="diag-label-strong">T_mix</text>
          </g>
        )}

        {kind === 'fan-duct' && (
          <g>
            <rect x="44" y="54" width="106" height="40" className="diag-fill" />
            <circle cx="176" cy="74" r="24" className="diag-fill-strong" />
            <rect x="202" y="54" width="114" height="40" className="diag-fill" />
            <line x1="60" y1="74" x2="144" y2="74" className="diag-steel" strokeWidth="3" markerEnd="url(#arrow-primary)" />
            <line x1="210" y1="74" x2="296" y2="74" className="diag-accent-line" markerEnd="url(#arrow-accent)" />
            <text x="176" y="78" textAnchor="middle" className="diag-label-sm">FAN</text>
            <text x="176" y="34" textAnchor="middle" className="diag-label-accent">{s('CFM')} · {s('dP')}</text>
            <text x="176" y="124" textAnchor="middle" className="diag-label">η = {s('eta')}</text>
          </g>
        )}

        {kind === 'refrigeration-cycle' && (
          <g>
            <rect x="74" y="28" width="212" height="90" rx="8" fill="none" className="diag-steel" strokeWidth="2.5" />
            <circle cx="286" cy="74" r="14" className="diag-fill-strong" />
            <rect x="140" y="16" width="80" height="24" rx="4" className="diag-fill" />
            <rect x="140" y="106" width="80" height="24" rx="4" className="diag-inner" />
            <text x="180" y="32" textAnchor="middle" className="diag-label-sm">Condenser</text>
            <text x="180" y="122" textAnchor="middle" className="diag-label-sm">Evaporator</text>
            <text x="58" y="78" textAnchor="end" className="diag-label-sm">h₄={s('h4')}</text>
            <text x="234" y="100" className="diag-label-sm">h₁={s('h1')}</text>
            <text x="308" y="54" className="diag-label-accent">h₂={s('h2')}</text>
          </g>
        )}

        {kind === 'boiler' && (
          <g>
            <rect x="116" y="34" width="128" height="80" rx="8" className="diag-fill-strong" />
            <line x1="46" y1="86" x2="114" y2="86" className="diag-accent-line" markerEnd="url(#arrow-accent)" />
            <line x1="244" y1="54" x2="314" y2="54" className="diag-steel" strokeWidth="3.5" markerEnd="url(#arrow-primary)" />
            <text x="78" y="74" textAnchor="middle" className="diag-label-accent">Gas (CFH)</text>
            <text x="282" y="42" textAnchor="middle" className="diag-label">{s('Q_out')}</text>
            <text x="180" y="78" textAnchor="middle" className="diag-label-strong">η = {s('eta')}</text>
            <text x="180" y="132" textAnchor="middle" className="diag-label">HHV = {s('HHV')}</text>
          </g>
        )}

        {kind === 'enthalpy-wheel' && (
          <g>
            <ellipse cx="180" cy="74" rx="18" ry="44" className="diag-fill-strong" />
            <line x1="44" y1="52" x2="316" y2="52" className="diag-accent-line" markerEnd="url(#arrow-accent)" />
            <line x1="316" y1="96" x2="44" y2="96" className="diag-steel" strokeWidth="3" markerEnd="url(#arrow-primary)" />
            <text x="90" y="42" textAnchor="middle" className="diag-label-accent">OA h={s('h_oa')}</text>
            <text x="270" y="42" textAnchor="middle" className="diag-label">Supply h_lvg</text>
            <text x="270" y="114" textAnchor="middle" className="diag-label">EA h={s('h_exh')}</text>
            <text x="180" y="136" textAnchor="middle" className="diag-label-strong">{s('CFM')} · ε = {s('eps')}</text>
          </g>
        )}
      </svg>
    </figure>
  );
}
