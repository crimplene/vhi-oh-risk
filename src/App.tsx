import { useMemo, useState, type ReactNode } from 'react'
import {
  Alert,
  Avatar,
  Button,
  Card,
  CardContent,
  Chip,
  CssBaseline,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  InputAdornment,
  IconButton,
  InputLabel,
  LinearProgress,
  MenuItem,
  Select,
  Stack,
  Step,
  StepLabel,
  Stepper,
  Switch,
  TextField,
  ThemeProvider,
  Typography,
  createTheme,
} from '@mui/material'
import {
  Add,
  AssignmentTurnedInOutlined,
  ChevronLeft,
  ChevronRight,
  DashboardOutlined,
  EventNoteOutlined,
  HealthAndSafetyOutlined,
  Menu as MenuIcon,
  MoreHoriz,
  NotificationsNone,
  Search,
  ShieldOutlined,
  VerifiedOutlined,
  WarningAmberOutlined,
  WorkOutlined,
} from '@mui/icons-material'
import { DataGrid, type GridColDef, type GridRenderCellParams } from '@mui/x-data-grid'
import { Link, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import {
  controlOptions,
  frequencyOptions,
  generateHazards,
  getConditionalHazards,
  generateRecommendations,
  getFunctionalAssessmentLevel,
  inferHazardCategory,
  scoreHazard,
} from './utils/assessment'
import { useWorkbenchStore } from './store/useWorkbenchStore'
import {
  modifierOptions,
  roleOptions,
  type ControlType,
  type ExposureFrequency,
  type HazardAssessment,
  type HazardRefinement,
  type Modifier,
  type ProfileStatus,
  type RoleCategory,
  type RoleProfile,
  type ReviewStatus,
} from './types'
import { getRefinementSummaryStats } from './utils/summary'
import {
  buildDefaultRefinementForHazard,
  isHavHazardName,
  isNoiseHazardName,
  isRefinementComplete,
} from './utils/refinement'
import { buildDecisionOutput } from './utils/decision'
import { buildStandardOutputObject } from './utils/output'

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#137c72', dark: '#0e5c55', light: '#e4f4f1' },
    secondary: { main: '#577c74' },
    background: { default: '#f5f8f7', paper: '#ffffff' },
    text: { primary: '#203b39', secondary: '#71817e' },
    success: { main: '#348a67' },
    warning: { main: '#d99b36' },
    error: { main: '#c85c57' },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: '"Segoe UI", Arial, sans-serif',
    h4: { fontWeight: 700, letterSpacing: '-0.04em' },
    h5: { fontWeight: 700, letterSpacing: '-0.03em' },
    h6: { fontWeight: 700, letterSpacing: '-0.02em' },
    button: { textTransform: 'none', fontWeight: 650 },
  },
  components: {
    MuiButton: { styleOverrides: { root: { borderRadius: 9, paddingInline: 16 } } },
    MuiCard: { styleOverrides: { root: { border: '1px solid #e8efed', boxShadow: '0 4px 16px rgba(27,65,58,.035)' } } },
    MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 9 } } },
  },
})

const navItems = [
  { label: 'Dashboard', path: '/', icon: <DashboardOutlined /> },
  { label: 'Profiles', path: '/profiles', icon: <WorkOutlined /> },
  { label: 'Reviews', path: '/reviews', icon: <AssignmentTurnedInOutlined /> },
  { label: 'Hazards', path: '/hazards', icon: <WarningAmberOutlined /> },
]

function createProfileId(): string {
  return `profile-${Date.now()}`
}

function currentTimestamp(): string {
  return new Date().toISOString()
}

function formatOutcomeLabel(value: string): string {
  return value
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function App() {
  const [mobileNav, setMobileNav] = useState(false)
  const pendingReviews = useWorkbenchStore((state) => state.profiles.filter((profile) => profile.reviewStatus === 'Pending review').length)
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <div className="app-shell">
        <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
          <div className="brand">
            <div className="brand-mark"><HealthAndSafetyOutlined /></div>
            <div><strong>Health Workbench</strong><small>OCCUPATIONAL HEALTH</small></div>
          </div>
          <div className="workspace-label">WORKSPACE</div>
          <nav className="side-nav">
            {navItems.map((item) => (
              <NavLink key={item.path} to={item.path} end={item.path === '/'} onClick={() => setMobileNav(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                {item.icon}<span>{item.label}</span>
                {item.label === 'Reviews' && pendingReviews > 0 && <span className="nav-count">{pendingReviews}</span>}
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-bottom">
            <div className="support-card"><div className="support-icon"><ShieldOutlined /></div><strong>People first, always.</strong><p>Thoughtful occupational health starts with understanding every role.</p></div>
            <div className="user-mini"><Avatar sx={{ width: 36, height: 36, bgcolor: '#d7ebe5', color: '#236e63', fontSize: 13, fontWeight: 700 }}>DM</Avatar><div><strong>Dr. Morgan</strong><small>Clinical reviewer</small></div><MoreHoriz sx={{ marginLeft: 'auto', color: '#82908d' }} /></div>
          </div>
        </aside>
        <main className="main-area">
          <header className="topbar">
            <IconButton className="mobile-menu" onClick={() => setMobileNav((value) => !value)}><MenuIcon /></IconButton>
            <div className="breadcrumb">Workspace <ChevronRight /> <strong>Occupational Health</strong></div>
            <div className="top-actions"><span className="environment-tag">DEMO WORKSPACE</span><IconButton><Search /></IconButton><IconButton><NotificationsNone /></IconButton><Avatar sx={{ width: 34, height: 34, bgcolor: '#d7ebe5', color: '#236e63', fontSize: 12, fontWeight: 700 }}>DM</Avatar></div>
          </header>
          <div className="page-wrap">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/profiles" element={<ProfilesPage />} />
              <Route path="/profiles/new" element={<ProfileWizard />} />
              <Route path="/profiles/:id/edit" element={<ProfileWizard />} />
              <Route path="/profiles/:id" element={<ProfileDetails />} />
              <Route path="/reviews" element={<ReviewsPage />} />
              <Route path="/hazards" element={<HazardsPage />} />
              <Route path="*" element={<Dashboard />} />
            </Routes>
          </div>
        </main>
      </div>
    </ThemeProvider>
  )
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<Typography variant="h4">{title}</Typography>{description && <Typography color="text.secondary" sx={{ mt: 0.7 }}>{description}</Typography>}</div>{action}</div>
}

function Dashboard() {
  const profiles = useWorkbenchStore((state) => state.profiles)
  const pending = profiles.filter((profile) => profile.reviewStatus === 'Pending review').length
  const submitted = profiles.filter((profile) => profile.status !== 'Draft').length
  const average = Math.round(profiles.reduce((sum, profile) => sum + profile.riskScore, 0) / Math.max(profiles.length, 1))
  const metrics = [
    { label: 'Profiles created', value: profiles.length, note: 'Across all work areas', icon: <WorkOutlined />, tint: 'mint' },
    { label: 'Profiles submitted', value: submitted, note: 'Ready for clinical review', icon: <AssignmentTurnedInOutlined />, tint: 'blue' },
    { label: 'Pending reviews', value: pending, note: 'Requires your attention', icon: <EventNoteOutlined />, tint: 'amber' },
    { label: 'Average risk score', value: average, note: 'Across active profiles', icon: <AssessmentIcon />, tint: 'rose' },
  ]
  const recent = [...profiles].sort((a, b) => (b.submittedAt ?? '').localeCompare(a.submittedAt ?? '')).slice(0, 4)
  return <>
    <PageHeading eyebrow="WEDNESDAY, 11 NOVEMBER 2026" title="Good morning, Dr. Morgan" description="Here’s an overview of occupational health activity across your workspace." action={<Button component={Link} to="/profiles/new" variant="contained" startIcon={<Add />}>Create profile</Button>} />
    <div className="metric-grid">{metrics.map((metric) => <Card className="metric-card" key={metric.label}><CardContent><div className={`metric-icon ${metric.tint}`}>{metric.icon}</div><div className="metric-label">{metric.label}</div><div className="metric-value">{metric.value}</div><div className="metric-note">{metric.note}</div></CardContent></Card>)}</div>
    <div className="dashboard-grid">
      <Card><CardContent className="section-card-content"><div className="section-heading"><div><Typography variant="h6">Recent profiles</Typography><Typography variant="body2" color="text.secondary">The latest role profiles in your workspace</Typography></div><Button component={Link} to="/profiles" endIcon={<ChevronRight />}>View all</Button></div><ProfileTable profiles={recent} compact /></CardContent></Card>
      <Card className="review-summary"><CardContent><div className="summary-top"><div className="summary-icon"><AssignmentTurnedInOutlined /></div><Chip label="ACTION NEEDED" size="small" className="attention-chip" /></div><Typography variant="h6" sx={{ mt: 2 }}>Reviews need your attention</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: 0.7 }}>There are {pending} submitted profiles waiting for a clinical decision.</Typography><div className="summary-stat"><span>Pending review</span><strong>{pending.toString().padStart(2, '0')}</strong></div><Button component={Link} to="/reviews" variant="contained" fullWidth endIcon={<ChevronRight />}>Go to reviews</Button></CardContent></Card>
    </div>
    <Card className="workflow-card"><CardContent><div className="section-heading"><div><Typography variant="h6">A clearer path to safer work</Typography><Typography variant="body2" color="text.secondary">From role details to an informed clinical decision.</Typography></div><Chip icon={<VerifiedOutlined />} label="4-step workflow" className="soft-chip" /></div><div className="workflow-steps">{[['01','Define the role','Capture work context'],['02','Assess exposure','Select roles and hazards'],['03','Apply controls','Score the remaining risk'],['04','Clinical review','Turn insight into action']].map(([number,title,detail])=><div className="workflow-step" key={number}><span>{number}</span><div><strong>{title}</strong><small>{detail}</small></div></div>)}</div></CardContent></Card>
  </>
}

function StatusChip({ status }: { status: ProfileStatus | ReviewStatus }) {
  const className = status === 'Approved' ? 'status-approved' : status === 'Pending review' || status === 'Submitted' ? 'status-pending' : status === 'Specialist review' ? 'status-specialist' : status === 'Clarification requested' ? 'status-clarification' : 'status-draft'
  return <Chip className={`status-chip ${className}`} size="small" label={status} />
}

function ProfileTable({ profiles, compact = false, onReview }: { profiles: RoleProfile[]; compact?: boolean; onReview?: (profile: RoleProfile) => void }) {
  const navigate = useNavigate()
  const columns = useMemo<GridColDef<RoleProfile>[]>(() => [
    { field: 'name', headerName: 'PROFILE NAME', flex: 1.3, minWidth: 170, renderCell: (params) => <button className="table-link" onClick={() => navigate(`/profiles/${params.row.id}`)}>{params.value}</button> },
    { field: 'status', headerName: 'STATUS', width: 175, renderCell: (params) => <StatusChip status={params.value as ProfileStatus} /> },
    { field: 'riskScore', headerName: 'RISK SCORE', width: 115, renderCell: (params) => <span className={`risk-value ${params.value >= 8 ? 'risk-high' : ''}`}>{params.value}</span> },
    { field: 'owner', headerName: 'OWNER', width: 135, renderCell: (params) => <span className="owner-cell"><Avatar sx={{ width: 25, height: 25, fontSize: 10, bgcolor: '#e4efec', color: '#45766d' }}>{String(params.value).split(' ').map((part: string) => part[0]).join('')}</Avatar>{params.value}</span> },
    ...(!compact ? [{ field: 'actions', headerName: '', width: 110, sortable: false, filterable: false, renderCell: (params: { row: RoleProfile }) => <Stack direction="row" spacing={0.25}><IconButton size="small" aria-label="View profile" onClick={() => navigate(`/profiles/${params.row.id}`)}><Search fontSize="small" /></IconButton>{onReview && params.row.reviewStatus === 'Pending review' && <IconButton size="small" aria-label="Review profile" onClick={() => onReview(params.row)}><AssignmentTurnedInOutlined fontSize="small" /></IconButton>}<IconButton size="small" aria-label="Edit profile" onClick={() => navigate(`/profiles/${params.row.id}/edit`)}><MoreHoriz fontSize="small" /></IconButton></Stack> }] : []),
  ], [compact, navigate, onReview])
  return <div className="data-grid-wrap"><DataGrid rows={profiles} columns={columns} getRowId={(row) => row.id} autoHeight hideFooter={compact || profiles.length <= 10} pageSizeOptions={[10, 25]} initialState={{ pagination: { paginationModel: { page: 0, pageSize: 10 } } }} disableRowSelectionOnClick sx={{ border: 0, '& .MuiDataGrid-columnHeaders': { background: '#f8faf9', borderBottom: '1px solid #e9efed' }, '& .MuiDataGrid-columnHeaderTitle': { fontSize: 10, fontWeight: 750, color: '#81908d', letterSpacing: '.08em' }, '& .MuiDataGrid-cell': { borderColor: '#f0f3f2' }, '& .MuiDataGrid-row:hover': { background: '#fbfdfc' }, '& .MuiDataGrid-columnSeparator': { display: 'none' } }} /></div>
}

function ProfilesPage() {
  const profiles = useWorkbenchStore((state) => state.profiles)
  const [query, setQuery] = useState('')
  const filteredProfiles = profiles.filter((profile) =>
    `${profile.name} ${profile.owner} ${profile.roles.join(' ')}`.toLowerCase().includes(query.toLowerCase()),
  )
  return <>
    <PageHeading eyebrow="ROLE MANAGEMENT" title="Role profiles" description="Build and maintain a clear picture of health risks across your workforce." action={<Button component={Link} to="/profiles/new" variant="contained" startIcon={<Add />}>New profile</Button>} />
    <Card><CardContent className="table-card-content"><div className="table-toolbar"><div><Typography variant="h6">All profiles</Typography><Typography variant="body2" color="text.secondary">{profiles.length} role profiles in your workspace</Typography></div><TextField size="small" placeholder="Search profiles" value={query} onChange={(event) => setQuery(event.target.value)} slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search sx={{ color: '#8a9996' }} /></InputAdornment> } }} /></div><ProfileTable profiles={filteredProfiles} /></CardContent></Card>
  </>
}

function ProfileWizard() {
  const { id } = useParams()
  const navigate = useNavigate()
  const existing = useWorkbenchStore((state) => state.profiles.find((profile) => profile.id === id))
  const saveProfile = useWorkbenchStore((state) => state.saveProfile)
  const [step, setStep] = useState(0)
  const [name, setName] = useState(existing?.name ?? '')
  const [description, setDescription] = useState(existing?.description ?? '')
  const [roles, setRoles] = useState<RoleCategory[]>(existing?.roles ?? [])
  const [modifiers, setModifiers] = useState<Modifier[]>(existing?.modifiers ?? [])
  const [hazards, setHazards] = useState<HazardAssessment[]>(existing?.hazards ?? [])
  const [error, setError] = useState('')
  const [showIncompleteOnly, setShowIncompleteOnly] = useState(false)
  const [expandedHazardId, setExpandedHazardId] = useState<string | null>(null)
  const steps = ['Profile details', 'Role selection', 'Modifiers', 'Hazard assessment', 'Review & submit']
  const exposureCredibilityOptions: HazardRefinement['exposure_credibility'][] = ['high', 'medium', 'low', 'unknown']
  const earlyDetectionOptions: HazardRefinement['early_detection'][] = ['available', 'limited', 'none', 'unknown']
  const peakExposureOptions: HazardRefinement['non_routine_peak_exposure'][] = ['yes', 'no', 'unknown']
  const dustTypeOptions: NonNullable<HazardRefinement['dust_type']>[] = ['respirable', 'inhalable', 'mixed', 'unknown']
  const bioContainmentOptions: NonNullable<HazardRefinement['bio_containment_level']>[] = ['bsl1', 'bsl2', 'bsl3', 'unknown']
  const thresholdBandOptions: NonNullable<HazardRefinement['noise_threshold_band']>[] = ['below', 'near', 'above', 'unknown']
  const controlTypeChipColor = (value: ControlType): 'success' | 'info' | 'warning' | 'error' | 'default' => {
    if (['Fully Enclosed', 'Engineering Controls'].includes(value)) return 'success'
    if (['Partially Enclosed', 'Extraction'].includes(value)) return 'info'
    if (value === 'PPE Primary') return 'warning'
    if (['Open', 'None'].includes(value)) return 'error'
    return 'default'
  }
  const exposureFrequencyChipColor = (value: ExposureFrequency): 'success' | 'info' | 'warning' | 'error' | 'default' => {
    if (value === 'Rare') return 'success'
    if (value === 'Occasional') return 'info'
    if (value === 'Regular') return 'warning'
    if (['Routine', 'Most Shifts'].includes(value)) return 'error'
    return 'default'
  }

  const toggle = <T extends string>(value: T, values: T[], setValues: (items: T[]) => void) => setValues(values.includes(value) ? values.filter((item) => item !== value) : [...values, value])
  const optionalHazards = getConditionalHazards(roles).filter((name) => !hazards.some((hazard) => hazard.name === name))
  const visibleHazards = showIncompleteOnly ? hazards.filter((hazard) => !hazard.refinementComplete) : hazards

  const getMissingRefinementFields = (hazard: HazardAssessment): string[] => {
    const r = hazard.refinement
    if (!r) return ['exposure credibility', 'early detection', 'non-routine peak exposure']

    const missing: string[] = []
    if (r.exposure_credibility === 'unknown') missing.push('exposure credibility')
    if (r.early_detection === 'unknown') missing.push('early detection')
    if (r.non_routine_peak_exposure === 'unknown') missing.push('non-routine peak exposure')

    if (hazard.category === 'Chemical' && (r.dust_type ?? 'unknown') === 'unknown') {
      missing.push('dust type')
    }

    if (hazard.category === 'Biological' && (r.bio_containment_level ?? 'unknown') === 'unknown') {
      missing.push('bio containment level')
    }

    if (hazard.category === 'Physical' && isNoiseHazardName(hazard.name) && (r.noise_threshold_band ?? 'unknown') === 'unknown') {
      missing.push('noise threshold band')
    }

    if (hazard.category === 'Physical' && isHavHazardName(hazard.name) && (r.hav_threshold_band ?? 'unknown') === 'unknown') {
      missing.push('HAV threshold band')
    }

    return missing
  }

  const toggleHazardExpanded = (hazardId: string) => {
    setExpandedHazardId((current) => current === hazardId ? null : hazardId)
  }

  const openFirstVisibleHazard = () => {
    setExpandedHazardId(visibleHazards[0]?.id ?? null)
  }

  const collapseHazards = () => {
    setExpandedHazardId(null)
  }

  const createHazardFromName = (hazardName: string): HazardAssessment => {
    const category = inferHazardCategory(hazardName)
    const base: HazardAssessment = {
      id: hazardName.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-'),
      name: hazardName,
      controlType: 'Unknown',
      exposureFrequency: 'Unknown',
      score: scoreHazard('Unknown', 'Unknown'),
      generatedAutomatically: false,
      category,
      refinement: buildDefaultRefinementForHazard(category, hazardName),
    }
    return {
      ...base,
      refinementComplete: isRefinementComplete(base),
    }
  }
  const selectRoles = (next: RoleCategory[]) => {
    setRoles(next)
    const names = generateHazards(next)
    setHazards(names.map((hazardName) => {
      const matched = existing?.hazards.find((hazard) => hazard.name === hazardName)
      const category = inferHazardCategory(hazardName)
      const base = matched ?? {
        ...createHazardFromName(hazardName),
        generatedAutomatically: true,
      }
      const withRefinement: HazardAssessment = {
        ...base,
        category,
        refinement: matched?.refinement ?? buildDefaultRefinementForHazard(category, hazardName),
      }
      return {
        ...withRefinement,
        refinementComplete: isRefinementComplete(withRefinement),
      }
    }))
  }
  const addOptionalHazard = (hazardName: string) => {
    setHazards((items) => {
      if (items.some((hazard) => hazard.name === hazardName)) return items
      return [...items, createHazardFromName(hazardName)]
    })
  }
  const updateHazard = (idValue: string, field: 'controlType' | 'exposureFrequency', value: ControlType | ExposureFrequency) => {
    setHazards((items) => items.map((hazard) => {
      if (hazard.id !== idValue) return hazard
      const updated = { ...hazard, [field]: value }
      const withScore = { ...updated, score: scoreHazard(updated.controlType, updated.exposureFrequency) }
      return { ...withScore, refinementComplete: isRefinementComplete(withScore) }
    }))
  }
  const updateHazardRefinement = <K extends keyof HazardRefinement>(idValue: string, field: K, value: NonNullable<HazardRefinement[K]>) => {
    setHazards((items) => items.map((hazard) => {
      if (hazard.id !== idValue) return hazard
      const category = hazard.category ?? inferHazardCategory(hazard.name)
      const nextRefinement = {
        ...(hazard.refinement ?? buildDefaultRefinementForHazard(category, hazard.name)),
        [field]: value,
      } as HazardRefinement
      const updated: HazardAssessment = {
        ...hazard,
        category,
        refinement: nextRefinement,
      }
      return {
        ...updated,
        refinementComplete: isRefinementComplete(updated),
      }
    }))
  }
  const riskScore = hazards.reduce((total, hazard) => total + hazard.score, 0)
  const functionalLevel = getFunctionalAssessmentLevel(modifiers)
  const recommendations = generateRecommendations(hazards, modifiers, riskScore)
  const refinementStats = getRefinementSummaryStats(hazards)
  const previewDecisionOutput = buildDecisionOutput(hazards, functionalLevel)
  const previewFinalOutput = buildStandardOutputObject(previewDecisionOutput)
  const advance = () => {
    if (step === 0 && !name.trim()) return setError('Add a profile name to continue.')
    if (step === 1 && roles.length === 0) return setError('Select at least one role category.')
    if (step === 3 && hazards.some((hazard) => !hazard.refinementComplete)) return setError('Complete hazard refinement fields before continuing.')
    setError('')
    setStep((current) => Math.min(current + 1, steps.length - 1))
  }
  const save = (submit: boolean) => {
    const decisionOutput = previewDecisionOutput
    const finalOutput = buildStandardOutputObject(decisionOutput)
    const profile: RoleProfile = {
      id: existing?.id ?? createProfileId(),
      name: name.trim(),
      description: description.trim(),
      roles,
      modifiers,
      hazards,
      status: submit ? 'Submitted' : 'Draft',
      reviewStatus: submit ? 'Pending review' : 'Not submitted',
      riskScore,
      functionalAssessmentLevel: functionalLevel,
      recommendation: recommendations,
      specialistReviewRequired: decisionOutput.specialist_review_required,
      decisionOutput,
      finalOutput,
      owner: existing?.owner ?? 'Jordan Lee',
      submittedAt: submit ? currentTimestamp() : existing?.submittedAt,
    }
    saveProfile(profile)
    navigate(submit ? '/reviews' : '/profiles')
  }
  return <div className="wizard-page">
    <div className="wizard-back"><Button component={Link} to="/profiles" startIcon={<ChevronLeft />} color="inherit">Back to profiles</Button></div>
    <PageHeading eyebrow="PROFILE BUILDER" title={existing ? 'Edit role profile' : 'Create a role profile'} description="Work through each step to build a thoughtful, review-ready assessment." />
    <Card className="wizard-card"><CardContent>
      <Stepper activeStep={step} alternativeLabel className="wizard-stepper">{steps.map((label) => <Step key={label}><StepLabel>{label}</StepLabel></Step>)}</Stepper>
      <Divider sx={{ my: 3 }} />
      <div className="wizard-content">
        {step === 0 && <div className="step-panel"><div className="step-icon"><WorkOutlined /></div><Typography variant="h5">Start with the role</Typography><Typography color="text.secondary" sx={{ mb: 3 }}>Give this profile a clear name and describe the work it covers.</Typography><div className="form-stack"><TextField label="Profile name" required fullWidth placeholder="e.g. Maintenance Technician" value={name} onChange={(event) => setName(event.target.value)} /><TextField label="Role description" fullWidth multiline minRows={4} placeholder="Describe the main responsibilities, work environment and typical tasks..." value={description} onChange={(event) => setDescription(event.target.value)} /></div></div>}
        {step === 1 && <div className="step-panel"><div className="step-icon"><WorkOutlined /></div><Typography variant="h5">What kind of work is involved?</Typography><Typography color="text.secondary" sx={{ mb: 3 }}>Select every category that applies. We’ll use these to generate a starting hazard list.</Typography><div className="selection-grid">{roleOptions.map((role) => <SelectionCard key={role} label={role} checked={roles.includes(role)} onClick={() => selectRoles(roles.includes(role) ? roles.filter((item) => item !== role) : [...roles, role])} />)}</div></div>}
        {step === 2 && <div className="step-panel"><div className="step-icon"><ShieldOutlined /></div><Typography variant="h5">Any additional role modifiers?</Typography><Typography color="text.secondary" sx={{ mb: 3 }}>Choose additional conditions or responsibilities that affect how this role is assessed.</Typography><div className="selection-grid">{modifierOptions.map((modifier) => <SelectionCard key={modifier} label={modifier} checked={modifiers.includes(modifier)} onClick={() => toggle(modifier, modifiers, setModifiers)} />)}</div><Alert severity="info" sx={{ mt: 2 }}>Driving, working at height, confined spaces and emergency response assign Functional Assessment Level 3.</Alert></div>}
        {step === 3 && (
          <div className="step-panel">
            <div className="step-icon"><WarningAmberOutlined /></div>
            <Typography variant="h5">Assess and refine the generated hazards</Typography>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
              Set control/frequency first, then complete conditional refinement fields for each hazard.
            </Typography>
            <div className="hazard-toolbar">
              <div className="hazard-progress-block">
                <div className="hazard-progress-head">
                  <strong>Refinement progress</strong>
                  <span>{refinementStats.complete}/{refinementStats.total} complete</span>
                </div>
                <LinearProgress variant="determinate" value={refinementStats.percent} sx={{ height: 8, borderRadius: 999 }} />
              </div>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                <FormControlLabel
                  control={<Switch size="small" checked={showIncompleteOnly} onChange={(event) => setShowIncompleteOnly(event.target.checked)} />}
                  label="Show incomplete only"
                />
                <Button size="small" variant="outlined" onClick={openFirstVisibleHazard}>Open first visible</Button>
                <Button size="small" variant="outlined" onClick={collapseHazards}>Collapse</Button>
              </Stack>
            </div>
            <Stack direction="row" spacing={1} sx={{ mb: 2, alignItems: 'center', flexWrap: 'wrap' }}>
              <Typography variant="caption" color="text.secondary">Legend:</Typography>
              <Chip size="small" variant="outlined" color="success" label="Lower / favourable" />
              <Chip size="small" variant="outlined" color="warning" label="Caution" />
              <Chip size="small" variant="outlined" color="error" label="Higher / adverse" />
              <Chip size="small" variant="outlined" color="default" label="Unknown / neutral" />
            </Stack>
            {optionalHazards.length > 0 && (
              <Alert severity="info" sx={{ mb: 2 }}>
                Optional hazards to consider for selected roles:
                <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap' }}>
                  {optionalHazards.map((hazardName) => (
                    <Button key={hazardName} size="small" variant="outlined" onClick={() => addOptionalHazard(hazardName)}>
                      + {hazardName}
                    </Button>
                  ))}
                </Stack>
              </Alert>
            )}
            <div className="hazard-editor">
              {visibleHazards.map((hazard) => {
                const isExpanded = expandedHazardId === hazard.id
                const missingFields = getMissingRefinementFields(hazard)
                return (
                  <div className={`hazard-refinement-card ${isExpanded ? 'expanded' : ''}`} key={hazard.id}>
                    <button type="button" className="hazard-card-header" onClick={() => toggleHazardExpanded(hazard.id)}>
                      <div className="hazard-title"><span className="hazard-bullet" /><strong>{hazard.name}</strong><small>{hazard.category ?? 'General'} · Auto-generated</small></div>
                      <div className="hazard-card-header-right">
                        <Stack className="hazard-core-chip-row" direction="row" spacing={0.75} sx={{ alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <Chip size="small" variant="outlined" color={controlTypeChipColor(hazard.controlType)} label={hazard.controlType} />
                          <Chip size="small" variant="outlined" color={exposureFrequencyChipColor(hazard.exposureFrequency)} label={hazard.exposureFrequency} />
                        </Stack>
                        <div className={`hazard-score ${hazard.score > 0 ? 'positive' : hazard.score < 0 ? 'negative' : ''}`}>{hazard.score > 0 ? '+' : ''}{hazard.score}</div>
                        <Chip
                          size="small"
                          variant="filled"
                          color={hazard.refinementComplete ? 'success' : 'warning'}
                          label={hazard.refinementComplete ? 'Complete' : 'Incomplete'}
                        />
                        <span className="hazard-expand-label">{isExpanded ? 'Hide' : 'Edit'}</span>
                      </div>
                    </button>

                    {!hazard.refinementComplete && (
                      <div className="hazard-missing-fields">Missing: {missingFields.join(', ')}</div>
                    )}

                    {isExpanded && (
                      <>
                        <div className="hazard-edit-controls">
                          <FormControl size="small"><InputLabel>Control type</InputLabel><Select label="Control type" value={hazard.controlType} onChange={(event) => updateHazard(hazard.id, 'controlType', event.target.value as ControlType)}>{controlOptions.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}</Select></FormControl>
                          <FormControl size="small"><InputLabel>Frequency</InputLabel><Select label="Frequency" value={hazard.exposureFrequency} onChange={(event) => updateHazard(hazard.id, 'exposureFrequency', event.target.value as ExposureFrequency)}>{frequencyOptions.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}</Select></FormControl>
                        </div>
                        <div className="hazard-refinement-grid">
                          <FormControl size="small" fullWidth>
                            <InputLabel>Exposure credibility</InputLabel>
                            <Select label="Exposure credibility" value={hazard.refinement?.exposure_credibility ?? 'unknown'} onChange={(event) => updateHazardRefinement(hazard.id, 'exposure_credibility', event.target.value as HazardRefinement['exposure_credibility'])}>
                              {exposureCredibilityOptions.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
                            </Select>
                          </FormControl>
                          <FormControl size="small" fullWidth>
                            <InputLabel>Early detection</InputLabel>
                            <Select label="Early detection" value={hazard.refinement?.early_detection ?? 'unknown'} onChange={(event) => updateHazardRefinement(hazard.id, 'early_detection', event.target.value as HazardRefinement['early_detection'])}>
                              {earlyDetectionOptions.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
                            </Select>
                          </FormControl>
                          <FormControl size="small" fullWidth>
                            <InputLabel>Non-routine peak exposure</InputLabel>
                            <Select label="Non-routine peak exposure" value={hazard.refinement?.non_routine_peak_exposure ?? 'unknown'} onChange={(event) => updateHazardRefinement(hazard.id, 'non_routine_peak_exposure', event.target.value as HazardRefinement['non_routine_peak_exposure'])}>
                              {peakExposureOptions.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
                            </Select>
                          </FormControl>

                          {hazard.category === 'Chemical' && (
                            <FormControl size="small" fullWidth>
                              <InputLabel>Dust type</InputLabel>
                              <Select label="Dust type" value={hazard.refinement?.dust_type ?? 'unknown'} onChange={(event) => updateHazardRefinement(hazard.id, 'dust_type', event.target.value as NonNullable<HazardRefinement['dust_type']>)}>
                                {dustTypeOptions.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
                              </Select>
                            </FormControl>
                          )}

                          {hazard.category === 'Biological' && (
                            <FormControl size="small" fullWidth>
                              <InputLabel>Bio containment level</InputLabel>
                              <Select label="Bio containment level" value={hazard.refinement?.bio_containment_level ?? 'unknown'} onChange={(event) => updateHazardRefinement(hazard.id, 'bio_containment_level', event.target.value as NonNullable<HazardRefinement['bio_containment_level']>)}>
                                {bioContainmentOptions.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
                              </Select>
                            </FormControl>
                          )}

                          {hazard.category === 'Physical' && isNoiseHazardName(hazard.name) && (
                              <FormControl size="small" fullWidth>
                                <InputLabel>Noise threshold band</InputLabel>
                                <Select label="Noise threshold band" value={hazard.refinement?.noise_threshold_band ?? 'unknown'} onChange={(event) => updateHazardRefinement(hazard.id, 'noise_threshold_band', event.target.value as NonNullable<HazardRefinement['noise_threshold_band']>)}>
                                  {thresholdBandOptions.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
                                </Select>
                              </FormControl>
                          )}

                          {hazard.category === 'Physical' && isHavHazardName(hazard.name) && (
                              <FormControl size="small" fullWidth>
                                <InputLabel>HAV threshold band</InputLabel>
                                <Select label="HAV threshold band" value={hazard.refinement?.hav_threshold_band ?? 'unknown'} onChange={(event) => updateHazardRefinement(hazard.id, 'hav_threshold_band', event.target.value as NonNullable<HazardRefinement['hav_threshold_band']>)}>
                                  {thresholdBandOptions.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
                                </Select>
                              </FormControl>
                          )}
                        </div>
                        <div className={`hazard-refinement-status ${hazard.refinementComplete ? 'complete' : 'incomplete'}`}>
                          {hazard.refinementComplete ? <VerifiedOutlined fontSize="small" /> : <WarningAmberOutlined fontSize="small" />}
                          <span>{hazard.refinementComplete ? 'Refinement complete' : 'Refinement incomplete — complete all required fields before continuing'}</span>
                        </div>
                      </>
                    )}
                  </div>
                )
              })}
              {visibleHazards.length === 0 && <Alert severity="success" sx={{ m: 2 }}>All hazards are complete. Disable “Show incomplete only” to review everything.</Alert>}
            </div>
            <div className="risk-total"><span>Total risk score</span><strong>{riskScore}</strong></div>
          </div>
        )}
        {step === 4 && (
          <div className="step-panel">
            <div className="step-icon"><VerifiedOutlined /></div>
            <Typography variant="h5">Ready for clinical review</Typography>
            <Typography color="text.secondary" sx={{ mb: 3 }}>Check the profile summary before submitting.</Typography>
            <div className="review-summary-grid">
              <div><span className="summary-label">PROFILE</span><strong>{name || 'Untitled profile'}</strong><p>{description || 'No role description provided.'}</p></div>
              <div><span className="summary-label">ROLE CATEGORIES</span><div className="chips-wrap">{roles.map((role) => <Chip key={role} label={role} size="small" />)}</div></div>
              <div><span className="summary-label">MODIFIERS</span><div className="chips-wrap">{modifiers.length ? modifiers.map((modifier) => <Chip key={modifier} label={modifier} size="small" variant="outlined" />) : <span>None selected</span>}</div></div>
              <div><span className="summary-label">ASSESSMENT</span><div className="assessment-metrics"><span><small>Hazards</small><strong>{hazards.length}</strong></span><span><small>Risk score</small><strong>{riskScore}</strong></span><span><small>Functional level</small><strong>{functionalLevel}</strong></span></div></div>
              <div><span className="summary-label">DETERMINISTIC OUTCOME</span><strong>{formatOutcomeLabel(previewDecisionOutput.outcome_type)}</strong></div>
              <div><span className="summary-label">OUTPUT OBJECT VERSION</span><strong>{previewFinalOutput.output_version}</strong></div>
              <div className="recommendation-preview"><span className="summary-label">MOCK CLINICAL RECOMMENDATIONS</span>{recommendations.map((item) => <div className="recommendation-line" key={item}><VerifiedOutlined />{item}</div>)}</div>
            </div>
            <Typography color="text.secondary" sx={{ mt: 2 }}>
              Hazard refinement complete: {refinementStats.complete}/{refinementStats.total} ({refinementStats.percent}%)
            </Typography>
          </div>
        )}
        </div>
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        <div className="wizard-footer"><Button color="inherit" disabled={step === 0} onClick={() => setStep((current) => current - 1)} startIcon={<ChevronLeft />}>Previous</Button><div className="wizard-footer-right">{step === 4 && <Button onClick={() => save(false)}>Save draft</Button>}{step < 4 ? <Button variant="contained" onClick={advance} endIcon={<ChevronRight />}>Continue</Button> : <Button variant="contained" onClick={() => save(true)} startIcon={<AssignmentTurnedInOutlined />}>Submit for review</Button>}</div></div>
    </CardContent></Card>
  </div>
}

function SelectionCard({ label, checked, onClick }: { label: string; checked: boolean; onClick: () => void }) {
  return <button type="button" className={`selection-card ${checked ? 'selected' : ''}`} onClick={onClick}><span className="selection-check">{checked ? '✓' : '+'}</span><span>{label}</span></button>
}

function ProfileDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const profile = useWorkbenchStore((state) => state.profiles.find((item) => item.id === id))
  if (!profile) return <Alert severity="warning">This role profile could not be found.</Alert>
  return <>
    <div className="wizard-back"><Button component={Link} to="/profiles" startIcon={<ChevronLeft />} color="inherit">Back to profiles</Button></div>
    <PageHeading eyebrow="ROLE PROFILE" title={profile.name} description={profile.description} action={<Stack direction="row" spacing={1}><StatusChip status={profile.status} /><Button variant="outlined" onClick={() => navigate(`/profiles/${profile.id}/edit`)}>Edit profile</Button></Stack>} />
  <div className="details-grid"><Card><CardContent><Typography variant="h6">Role & modifiers</Typography><div className="detail-block"><span className="summary-label">ROLE CATEGORIES</span><div className="chips-wrap">{profile.roles.map((role) => <Chip key={role} label={role} size="small" />)}</div></div><div className="detail-block"><span className="summary-label">MODIFIERS</span><div className="chips-wrap">{profile.modifiers.length ? profile.modifiers.map((item) => <Chip key={item} label={item} size="small" variant="outlined" />) : 'None selected'}</div></div><div className="assessment-metrics"><span><small>Risk score</small><strong>{profile.riskScore}</strong></span><span><small>Functional level</small><strong>{profile.functionalAssessmentLevel}</strong></span><span><small>Specialist review</small><strong>{profile.specialistReviewRequired ? 'Required' : 'Not indicated'}</strong></span></div>{profile.decisionOutput && <div className="detail-block"><span className="summary-label">OUTCOME TYPE</span><strong>{formatOutcomeLabel(profile.decisionOutput.outcome_type)}</strong></div>}{profile.finalOutput && <div className="detail-block"><span className="summary-label">OUTPUT OBJECT</span><strong>{profile.finalOutput.output_version}</strong><p>Generated: {new Date(profile.finalOutput.generated_at).toLocaleString('en-GB')}</p></div>}</CardContent></Card><Card><CardContent><Typography variant="h6" sx={{ mb: 2 }}>Clinical recommendations</Typography>{profile.recommendation.map((item) => <div className="recommendation-line" key={item}><VerifiedOutlined />{item}</div>)}{profile.decisionOutput && <><Typography variant="subtitle2" sx={{ mt: 2 }}>Decision rationale</Typography>{profile.decisionOutput.rationale.slice(0, 5).map((line) => <div className="recommendation-line" key={line}><VerifiedOutlined />{line}</div>)}</>}{profile.finalOutput && <><Typography variant="subtitle2" sx={{ mt: 2 }}>Triggered actions</Typography>{profile.finalOutput.triggered_actions.slice(0, 6).map((line) => <div className="recommendation-line" key={line}><VerifiedOutlined />{line}</div>)}</>}</CardContent></Card></div>
    <Card sx={{ mt: 2 }}>
      <CardContent>
        <Typography variant="h6" sx={{ mb: 1.5 }}>Audit trail</Typography>
        {profile.auditTrail?.length ? profile.auditTrail.slice().reverse().map((entry) => (
          <div className="recommendation-line" key={entry.id}>
            <VerifiedOutlined />
            {new Date(entry.timestamp).toLocaleString('en-GB')} · {entry.eventType}
            {entry.fromReviewStatus && entry.toReviewStatus ? ` (${entry.fromReviewStatus} → ${entry.toReviewStatus})` : ''}
            {entry.note ? ` · ${entry.note}` : ''}
          </div>
        )) : <Typography color="text.secondary">No audit events recorded yet.</Typography>}
      </CardContent>
    </Card>
    <Card sx={{ mt: 2 }}><CardContent><Typography variant="h6" sx={{ mb: 2 }}>Hazard assessment</Typography><HazardTable hazards={profile.hazards} includeRefinement /></CardContent></Card>
  </>
}

function HazardTable({ hazards, includeRefinement = false, chipifyCoreFields = false }: { hazards: HazardAssessment[]; includeRefinement?: boolean; chipifyCoreFields?: boolean }) {
  const normalizeRefinementLabel = (value: string): string => value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
  const controlTypeColor = (value: HazardAssessment['controlType']): 'success' | 'info' | 'warning' | 'error' | 'default' => {
    if (['Fully Enclosed', 'Engineering Controls'].includes(value)) return 'success'
    if (['Partially Enclosed', 'Extraction'].includes(value)) return 'info'
    if (value === 'PPE Primary') return 'warning'
    if (['Open', 'None'].includes(value)) return 'error'
    return 'default'
  }
  const exposureFrequencyColor = (value: HazardAssessment['exposureFrequency']): 'success' | 'info' | 'warning' | 'error' | 'default' => {
    if (value === 'Rare') return 'success'
    if (value === 'Occasional') return 'info'
    if (value === 'Regular') return 'warning'
    if (['Routine', 'Most Shifts'].includes(value)) return 'error'
    return 'default'
  }
  type RefinementField = 'credibility' | 'earlyDetection' | 'nonRoutinePeak'
  const refinementChipColor = (field: RefinementField, value: string): 'success' | 'warning' | 'error' | 'default' => {
    if (field === 'credibility') {
      if (value === 'high') return 'success'
      if (value === 'medium') return 'warning'
      if (value === 'low') return 'error'
      return 'default'
    }

    if (field === 'earlyDetection') {
      if (value === 'available') return 'success'
      if (value === 'limited') return 'warning'
      if (value === 'none') return 'error'
      return 'default'
    }

    if (value === 'yes') return 'warning'
    if (value === 'no') return 'default'
    return 'default'
  }
  const renderRefinementChip = (field: RefinementField, raw: string) => {
    const value = raw || 'unknown'
    return <Chip size="small" variant="outlined" color={refinementChipColor(field, value)} label={normalizeRefinementLabel(value)} />
  }

  const columns: GridColDef<HazardAssessment>[] = [
    { field: 'name', headerName: 'HAZARD', flex: 1, minWidth: 160 },
    {
      field: 'controlType',
      headerName: 'CONTROL TYPE',
      flex: 1,
      minWidth: 150,
      renderCell: (params: GridRenderCellParams<HazardAssessment>) => chipifyCoreFields
        ? <Chip size="small" variant="outlined" color={controlTypeColor(params.row.controlType)} label={params.row.controlType} />
        : <>{params.row.controlType}</>,
    },
    {
      field: 'exposureFrequency',
      headerName: 'EXPOSURE FREQUENCY',
      flex: 1,
      minWidth: 170,
      renderCell: (params: GridRenderCellParams<HazardAssessment>) => chipifyCoreFields
        ? <Chip size="small" variant="outlined" color={exposureFrequencyColor(params.row.exposureFrequency)} label={params.row.exposureFrequency} />
        : <>{params.row.exposureFrequency}</>,
    },
    { field: 'score', headerName: 'SCORE', width: 100, renderCell: (params) => <span className="risk-value">{params.value > 0 ? '+' : ''}{params.value}</span> },
    ...(includeRefinement
      ? [
        {
          field: 'exposureCredibility',
          headerName: 'CREDIBILITY',
          minWidth: 140,
          flex: 0.8,
          sortable: false,
          renderCell: (params: GridRenderCellParams<HazardAssessment>) => renderRefinementChip('credibility', params.row.refinement?.exposure_credibility ?? 'unknown'),
        },
        {
          field: 'earlyDetection',
          headerName: 'EARLY DETECTION',
          minWidth: 150,
          flex: 0.9,
          sortable: false,
          renderCell: (params: GridRenderCellParams<HazardAssessment>) => renderRefinementChip('earlyDetection', params.row.refinement?.early_detection ?? 'unknown'),
        },
        {
          field: 'nonRoutinePeakExposure',
          headerName: 'NON-ROUTINE PEAK',
          minWidth: 170,
          flex: 1,
          sortable: false,
          renderCell: (params: GridRenderCellParams<HazardAssessment>) => renderRefinementChip('nonRoutinePeak', params.row.refinement?.non_routine_peak_exposure ?? 'unknown'),
        },
      ]
      : []),
  ]
  return <>
    <DataGrid rows={hazards} columns={columns} getRowId={(row) => row.id} autoHeight hideFooter disableRowSelectionOnClick sx={{ border: 0, '& .MuiDataGrid-columnHeaders': { background: '#f8faf9' }, '& .MuiDataGrid-columnHeaderTitle': { fontSize: 10, fontWeight: 750, color: '#81908d', letterSpacing: '.08em' }, '& .MuiDataGrid-columnSeparator': { display: 'none' } }} />
    {(includeRefinement || chipifyCoreFields) && <Stack direction="row" spacing={1} sx={{ mt: 1.25, alignItems: 'center', flexWrap: 'wrap' }}>
      <Typography variant="caption" color="text.secondary">Legend:</Typography>
      {chipifyCoreFields && <>
        <Chip size="small" variant="outlined" color="success" label="Lower exposure" />
        <Chip size="small" variant="outlined" color="warning" label="Moderate exposure" />
        <Chip size="small" variant="outlined" color="error" label="Higher exposure" />
      </>}
      <Chip size="small" variant="outlined" color="success" label="Favourable" />
      <Chip size="small" variant="outlined" color="warning" label="Caution" />
      <Chip size="small" variant="outlined" color="error" label="Adverse" />
      <Chip size="small" variant="outlined" color="default" label="Unknown / Neutral" />
    </Stack>}
  </>
}

function ReviewsPage() {
  const profiles = useWorkbenchStore((state) => state.profiles)
  const updateReview = useWorkbenchStore((state) => state.updateReview)
  const lastReviewError = useWorkbenchStore((state) => state.lastReviewError)
  const clearReviewError = useWorkbenchStore((state) => state.clearReviewError)
  const [selected, setSelected] = useState<RoleProfile | null>(null)
  const [note, setNote] = useState('')
  const reviewable = profiles.filter((profile) => profile.status !== 'Draft')
  const handleAction = (reviewStatus: ReviewStatus) => {
    if (!selected) return
    const result = updateReview(selected.id, reviewStatus, note.trim() || undefined)
    if (!result.ok) return
    setSelected(null)
    setNote('')
    clearReviewError()
  }
  const columns: GridColDef<RoleProfile>[] = [
    { field: 'name', headerName: 'PROFILE', flex: 1.3, minWidth: 180, renderCell: (params) => <strong className="grid-profile-name">{params.value}</strong> },
    { field: 'owner', headerName: 'OWNER', width: 140 },
    { field: 'riskScore', headerName: 'RISK SCORE', width: 120, renderCell: (params) => <strong>{params.value}</strong> },
    { field: 'reviewStatus', headerName: 'REVIEW STATUS', width: 190, renderCell: (params) => <StatusChip status={params.value as ReviewStatus} /> },
    { field: 'submittedAt', headerName: 'SUBMITTED', width: 140, renderCell: (params) => params.value ? new Date(params.value as string).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—' },
    {
      field: 'actions',
      headerName: '',
      width: 125,
      sortable: false,
      renderCell: (params) => {
        const actionable = params.row.reviewStatus === 'Pending review' || params.row.reviewStatus === 'Specialist review'
        return <Button size="small" variant={actionable ? 'contained' : 'outlined'} disabled={!actionable} onClick={() => {
          setSelected(params.row)
          clearReviewError()
        }}>{params.row.reviewStatus === 'Specialist review' ? 'Resolve' : 'Review'}</Button>
      },
    },
  ]
  return <>
    <PageHeading eyebrow="CLINICAL WORKSPACE" title="Clinical reviews" description="Review submitted role profiles and record a clear clinical outcome." />
    <div className="review-banner"><div className="summary-icon"><AssignmentTurnedInOutlined /></div><div><strong>{profiles.filter((profile) => profile.reviewStatus === 'Pending review').length} profiles awaiting review</strong><p>Prioritise profiles with elevated risk scores or specialist review indicators.</p></div></div>
    <Card><CardContent className="table-card-content"><div className="table-toolbar"><div><Typography variant="h6">Submitted profiles</Typography><Typography variant="body2" color="text.secondary">All profiles sent for clinical review</Typography></div><Chip label={`${reviewable.length} profiles`} className="soft-chip" /></div><DataGrid rows={reviewable} columns={columns} getRowId={(row) => row.id} autoHeight hideFooter disableRowSelectionOnClick sx={{ border: 0, '& .MuiDataGrid-columnHeaders': { background: '#f8faf9' }, '& .MuiDataGrid-columnHeaderTitle': { fontSize: 10, fontWeight: 750, color: '#81908d', letterSpacing: '.08em' }, '& .MuiDataGrid-columnSeparator': { display: 'none' } }} /></CardContent></Card>
    <Dialog open={Boolean(selected)} onClose={() => {
      setSelected(null)
      clearReviewError()
    }} maxWidth="lg" fullWidth><DialogTitle>Clinical review · {selected?.name}</DialogTitle><DialogContent dividers>{selected && <><div className="dialog-profile-summary"><div><span className="summary-label">ROLE DESCRIPTION</span><p>{selected.description || 'No role description provided.'}</p></div><div><span className="summary-label">ROLE CATEGORIES</span><div className="chips-wrap">{selected.roles.map((role) => <Chip key={role} label={role} size="small" />)}</div></div><div><span className="summary-label">MODIFIERS</span><div className="chips-wrap">{selected.modifiers.length ? selected.modifiers.map((modifier) => <Chip key={modifier} label={modifier} size="small" variant="outlined" />) : 'None selected'}</div></div></div><div className="dialog-profile-meta"><StatusChip status={selected.reviewStatus} /><span>Risk score <strong>{selected.riskScore}</strong></span><span>Functional assessment <strong>Level {selected.functionalAssessmentLevel}</strong></span><span>Specialist review <strong>{selected.specialistReviewRequired ? 'Required' : 'Not indicated'}</strong></span></div>{lastReviewError && <Alert severity="error" sx={{ mt: 2 }}>{lastReviewError}</Alert>}<Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>Hazards and controls</Typography><HazardTable hazards={selected.hazards} includeRefinement chipifyCoreFields /><Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>Mock recommendations</Typography>{selected.recommendation.map((item) => <div className="recommendation-line" key={item}><VerifiedOutlined />{item}</div>)}<TextField label="Clinical notes" multiline minRows={3} fullWidth sx={{ mt: 2 }} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Add context for the decision (optional)" /></>}</DialogContent><DialogActions className="dialog-actions"><Button onClick={() => handleAction('Clarification requested')} color="warning">Request clarification</Button><Button onClick={() => handleAction('Specialist review')} color="secondary" disabled={selected?.reviewStatus === 'Specialist review'}>Specialist review</Button><Button variant="contained" onClick={() => handleAction('Approved')}>Approve</Button></DialogActions></Dialog>
  </>
}

function HazardsPage() {
  const profiles = useWorkbenchStore((state) => state.profiles)
  const catalog = [
    ['Noise','Manufacturing/Production · Maintenance/Engineering','Audiometry review'],
    ['Hand Arm Vibration','Maintenance/Engineering','HAV symptom surveillance'],
    ['Manual Handling','Maintenance/Engineering · Healthcare/Biological','Musculoskeletal assessment'],
    ['Machinery','Manufacturing/Production · Maintenance/Engineering','Risk-based review'],
    ['Chemical Exposure','Manufacturing · Maintenance · Laboratory · Chemical Handling','Respiratory / skin surveillance'],
    ['Dust','Manufacturing/Production · Maintenance/Engineering','Respiratory surveillance'],
    ['Fibrogenic Dust','Manufacturing/Production · Maintenance/Engineering · Chemical Handling','Enhanced respiratory surveillance / specialist escalation'],
    ['Respiratory Irritants','Manufacturing/Production · Maintenance/Engineering · Laboratory · Chemical Handling','Respiratory health review and control check'],
    ['Respiratory Sensitizers','Manufacturing/Production · Maintenance/Engineering · Chemical Handling','Respiratory sensitisation surveillance'],
    ['Dermal Irritants/Sensitisers','Manufacturing/Production · Maintenance/Engineering · Chemical Handling','Skin surveillance and control review'],
    ['CMR Substances','Manufacturing/Production · Maintenance/Engineering · Laboratory · Chemical Handling','Specialist review required pathway'],
    ['Cytotoxic Agents','Laboratory Work','Specialist review and controlled handling pathway'],
    ['Biological Agents','Laboratory Work · Healthcare/Biological','Immunisation / infection surveillance'],
    ['Sharps','Laboratory Work · Healthcare/Biological','Exposure incident process'],
    ['Heat / Cold / UV','Outdoor/Environmental','Thermal and skin protection'],
    ['DSE / Ergonomics','Office/DSE','Ergonomic workstation assessment'],
  ]
  const generated = new Set(profiles.flatMap((profile) => profile.hazards.map((hazard) => hazard.name)))
  return <>
    <PageHeading eyebrow="EXPOSURE LIBRARY" title="Hazard catalogue" description="A practical reference for automatically generated hazards and typical follow-up." action={<Chip icon={<ShieldOutlined />} label={`${generated.size} active hazards`} className="soft-chip" />} />
    <div className="hazard-catalog">{catalog.map(([name, sources, followup]) => <Card key={name}><CardContent><div className="catalog-card-top"><div className="catalog-icon"><WarningAmberOutlined /></div><Chip label={generated.has(name.split(' / ')[0]) ? 'IN USE' : 'AVAILABLE'} size="small" className={generated.has(name.split(' / ')[0]) ? 'status-chip status-pending' : 'status-chip status-draft'} /></div><Typography variant="h6" sx={{ mt: 2 }}>{name}</Typography><div className="catalog-label">GENERATED FROM</div><Typography variant="body2" color="text.secondary">{sources}</Typography><div className="catalog-label">TYPICAL FOLLOW-UP</div><Typography variant="body2">{followup}</Typography></CardContent></Card>)}</div>
    <Alert severity="info" sx={{ mt: 2 }}>Hazards are generated from selected role categories. This POC uses rule-based recommendations only; it is not clinical advice or a substitute for a competent risk assessment.</Alert>
  </>
}

function AssessmentIcon() {
  return <AssignmentTurnedInOutlined />
}

export default App
