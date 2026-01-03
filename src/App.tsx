import './App.css'
import Modal from './Modal'
import { type CSSProperties, useState, useEffect, type ChangeEvent } from 'react'

// Base URL for backend API
const API_BASE_URL = 'https://mood-events.onrender.com'

type AuthView = 'login' | 'register' | 'dashboard'
type DashboardView = 'call' | 'signals' | 'campaigns'

type Lead = {
  name: string
  number: string
  intent: 'High Intent' | 'Medium Intent' | 'Low Intent'
  date: string
  callSummary?: string
  personNature?: string
  personalInfo?: string
}

type SimpleLead = {
  id: string
  name: string
  number: string
}

type Campaign = {
  batch_id: string
  record_id?: string
  goal: string
  roadmap: string
  start_date: string
  end_date: string
  phone_numbers: string[]
}

function App() {
  const [view, setView] = useState<AuthView>('login')
  const [dashboardView, setDashboardView] = useState<DashboardView>('call')
  const [showAuth, setShowAuth] = useState(false)

  // Form state
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')

  const [leadData, setLeadData] = useState<Lead[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Call page state
  const [callName, setCallName] = useState('')
  const [callNumber, setCallNumber] = useState('')
  const [simpleLeads, setSimpleLeads] = useState<SimpleLead[]>([])
  const [showDuplicateModal, setShowDuplicateModal] = useState(false)
  const [showLoginErrorModal, setShowLoginErrorModal] = useState(false)
  const [showRegisterSuccessModal, setShowRegisterSuccessModal] = useState(false)
  const [showCallAllModal, setShowCallAllModal] = useState(false)
  const [showUploadResultModal, setShowUploadResultModal] = useState(false)
  const [showCampaignSuccessModal, setShowCampaignSuccessModal] = useState(false)
  const [showStartCallingSuccessModal, setShowStartCallingSuccessModal] = useState(false)
  const [uploadResult, setUploadResult] = useState<{total: number, success: number, failed: number, details: any[]} | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [campaignGoal, setCampaignGoal] = useState('')
  const [campaignRoadmap, setCampaignRoadmap] = useState('')
  const [campaignStartDate, setCampaignStartDate] = useState('')
  const [selectedPhoneNumbers, setSelectedPhoneNumbers] = useState<string[]>([])
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [expandedCampaignId, setExpandedCampaignId] = useState<string | null>(null)
  const [showEditCampaignModal, setShowEditCampaignModal] = useState(false)
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null)
  const [showSidebar, setShowSidebar] = useState(false)
  const [editCampaignGoal, setEditCampaignGoal] = useState('')
  const [editCampaignRoadmap, setEditCampaignRoadmap] = useState('')
  const [editCampaignStartDate, setEditCampaignStartDate] = useState('')
  const [editSelectedPhoneNumbers, setEditSelectedPhoneNumbers] = useState<string[]>([])
  const [allClients, setAllClients] = useState<SimpleLead[]>([])
  const [phoneInputMethod, setPhoneInputMethod] = useState<'manual' | 'excel'>('manual')
  const [excelFile, setExcelFile] = useState<File | null>(null)
  const [isCreatingCampaign, setIsCreatingCampaign] = useState(false)

  const isLogin = view === 'login'


  useEffect(() => {
  const fetchSimpleLeads = async () => {
    setLoading(true)
    setError("")

    try {
      const token = localStorage.getItem("token")

      const res = await fetch(`${API_BASE_URL}/airtable/getclients`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          auth: `Bearer ${token}`
        },
        body: JSON.stringify({}) // يمكن تركها فارغة إذا لا تحتاج بيانات إضافية
      })

      if (res.status === 401) {
        localStorage.removeItem("token")
        setView("login")
        return
      }

      const data = await res.json()

      // حول البيانات إلى صيغة SimpleLead
      const leads: SimpleLead[] = (data.records || []).map((r: any) => ({
        id: r.id,
        name: r.fields.Name ?? '',
        number: r.fields.Number ?? ''
      }))
      

      setSimpleLeads(leads)
    } catch (err) {
      console.error("Error fetching simple leads:", err)
      setError("Failed to load potential clients.")
    } finally {
      setLoading(false)
    }
  }

  // استدعي الدالة عند دخول dashboard & call page
  if (view === "dashboard" && dashboardView === "call") {
    fetchSimpleLeads()
  }
}, [view, dashboardView])
  // Auto-login if token exists
  useEffect(() => {
    const token = localStorage.getItem("token")
    if (token) {
      setView("dashboard")
    }
  }, [])

  // REGISTER
const handleRegister = async () => {
  setError('') // امسح أي خطأ سابق

  if (!email || !password || !name) {
    setError('You must fill all fields')
    return
  }

  if (password !== confirm) {
    setError('Passwords do not match')
    return
  }

  try {
    const res = await fetch(`${API_BASE_URL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_name: name,
        email,
        password
      })
    })

    const data = await res.json()
    console.log("REGISTER RESPONSE:", data)

    if (res.ok && data?.session?.access_token) {
      console.log("token", data.session.access_token)
      localStorage.setItem("token", data.session.access_token)
      setError('') // امسح أي أخطاء
      setShowRegisterSuccessModal(true) // عرض بوب أب النجاح
    } else {
      setError(data?.detail || 'Registration failed') // عرض الخطأ من backend
    }
  } catch (err: any) {
    console.error('Register error:', err)
    setError(err.message || 'Network error')
  }
}



  // LOGIN
  const handleLogin = async () => {
    if (!email || !password) {
      setError('You must fill all fields')
      return
    }
    
    try {
      const res = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
    
      const data = await res.json()
      console.log("LOGIN RESPONSE:", data)
    
      if (data?.session?.access_token) {
        localStorage.setItem("token", data.session.access_token)
        setView('dashboard')
        setError('') // امسح أي أخطاء سابقة
      } else {
        // عرض بوب أب بدلاً من رسالة الخطأ في الصفحة
        setShowLoginErrorModal(true)
        setError('') // امسح رسالة الخطأ القديمة
      }
    } catch (err) {
      console.error('Login error:', err)
      setShowLoginErrorModal(true)
      setError('') // امسح رسالة الخطأ القديمة
    }
  }

  // Fetch Airtable leads from backend
  const fetchLeadsFromBackend = async () => {
    setLoading(true)
    setError('')

    try {
      const token = localStorage.getItem("token")

      const res = await fetch(`${API_BASE_URL}/airtable`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          auth: `Bearer ${token}` 
        },
      })

      if (res.status === 401) {
        localStorage.removeItem("token")
        setView("login")
        return
      }

      const data = await res.json()
      const leads: Lead[] = (data.records || []).map((r: any) => ({
        name: r.fields.Name,
        number: r.fields.Number,
        intent: r.fields.Intent,
        date: r.fields.Date || new Date(r.createdTime).toLocaleDateString(),
        callSummary: r.fields['Call Summary'] || r.fields['CallSummary'] || '',
        personNature: r.fields['Person Nature'] || r.fields['PersonNature'] || '',
        personalInfo: r.fields['Person info'] || r.fields['Personal Info'] || r.fields['PersonalInfo'] || ''
      }))

      setLeadData(leads)
    } catch (err) {
      console.error('Error fetching leads:', err)
      setError('Failed to load leads.')
    } finally {
      setLoading(false)
    }
  }

  // Load leads when dashboard appears
useEffect(() => {
  if (view === 'dashboard' && dashboardView === 'signals') {
    fetchLeadsFromBackend()
  }
}, [view, dashboardView])

  // Fetch campaigns from backend
  const fetchCampaigns = async () => {
    setLoading(true)
    setError('')

    try {
      const token = localStorage.getItem("token")

      const res = await fetch(`${API_BASE_URL}/campaigns`, {
        method: 'GET',
        headers: { 
          'Content-Type': 'application/json',
          auth: `Bearer ${token}` 
        },
      })

      if (res.status === 401) {
        localStorage.removeItem("token")
        setView("login")
        return
      }

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}))
        setError(errorData?.detail || 'Failed to load campaigns')
        return
      }

      const data = await res.json()
      console.log('Campaigns API Response:', data)
      
      const campaignsList: Campaign[] = (data.campaigns || []).map((campaign: any) => {
        // Handle phone_numbers - could be array, string, or undefined
        // Also check for phone_number (singular) as fallback
        let phoneNumbers: string[] = []
        const phoneData = campaign.phone_numbers || campaign.phone_number
        
        if (phoneData) {
          if (Array.isArray(phoneData)) {
            phoneNumbers = phoneData.filter((p: any) => p && typeof p === 'string')
          } else if (typeof phoneData === 'string') {
            // If it's a string, try to parse it or split by comma
            try {
              const parsed = JSON.parse(phoneData)
              phoneNumbers = Array.isArray(parsed) 
                ? parsed.filter((p: any) => p && typeof p === 'string')
                : [phoneData]
            } catch {
              // If not JSON, split by comma or use as single item
              phoneNumbers = phoneData.includes(',') 
                ? phoneData.split(',').map((p: string) => p.trim()).filter((p: string) => p)
                : [phoneData]
            }
          }
        }
        
        console.log('Processed campaign:', {
          batch_id: campaign.batch_id,
          phone_numbers: phoneNumbers,
          original_phone_numbers: campaign.phone_numbers,
          original_phone_number: campaign.phone_number
        })
        
        return {
          batch_id: campaign.batch_id || '',
          record_id: campaign.record_id || campaign.batch_id || '',
          goal: campaign.goal || '',
          roadmap: campaign.roadmap || '',
          start_date: campaign.start_date || '',
          end_date: campaign.end_date || '',
          phone_numbers: phoneNumbers
        }
      })

      setCampaigns(campaignsList)
    } catch (err) {
      console.error('Error fetching campaigns:', err)
      setError('Failed to load campaigns.')
    } finally {
      setLoading(false)
    }
  }

  // Load campaigns when campaigns view appears
  useEffect(() => {
    if (view === 'dashboard' && dashboardView === 'campaigns') {
      fetchCampaigns()
      fetchAllClients()
    }
  }, [view, dashboardView])

  // Fetch all clients for phone number selection
  const fetchAllClients = async () => {
    try {
      const token = localStorage.getItem("token")
      const res = await fetch(`${API_BASE_URL}/airtable/getclients`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          auth: `Bearer ${token}`
        },
        body: JSON.stringify({})
      })

      if (res.status === 401) {
        localStorage.removeItem("token")
        setView("login")
        return
      }

      const data = await res.json()
      const clients: SimpleLead[] = (data.records || []).map((r: any) => ({
        id: r.id,
        name: r.fields.Name ?? '',
        number: r.fields.Number ?? ''
      }))
      setAllClients(clients)
    } catch (err) {
      console.error('Error fetching clients:', err)
    }
  }

  // Update campaign function
  const updateCampaign = async () => {
    if (!editingCampaign) return

    setLoading(true)
    setError('')

    try {
      const token = localStorage.getItem("token")
      
      // Prepare update data
      const updateData: any = {}
      
      if (editCampaignGoal !== editingCampaign.goal) {
        updateData.goal = editCampaignGoal
      }
      
      if (editCampaignRoadmap !== editingCampaign.roadmap) {
        updateData.roadmap = editCampaignRoadmap
      }
      
      if (editCampaignStartDate) {
        // Convert to ISO format
        const startDateISO = new Date(editCampaignStartDate).toISOString()
        updateData.start_date = startDateISO
      }
      
      if (JSON.stringify(editSelectedPhoneNumbers.sort()) !== JSON.stringify((editingCampaign.phone_numbers || []).sort())) {
        updateData.phone_numbers = editSelectedPhoneNumbers
      }

      // Only send request if there are changes
      if (Object.keys(updateData).length === 0) {
        setError('No changes to save')
        setLoading(false)
        return
      }

      const recordId = editingCampaign.record_id || editingCampaign.batch_id
      const res = await fetch(`${API_BASE_URL}/campaigns/${recordId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          auth: `Bearer ${token}`
        },
        body: JSON.stringify(updateData)
      })

      if (res.status === 401) {
        localStorage.removeItem("token")
        setView("login")
        return
      }

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}))
        setError(errorData?.detail || 'Failed to update campaign')
        return
      }

      // Refresh campaigns list
      await fetchCampaigns()
      
      // Close modal and reset form
      setShowEditCampaignModal(false)
      setEditingCampaign(null)
      setEditCampaignGoal('')
      setEditCampaignRoadmap('')
      setEditCampaignStartDate('')
      setEditSelectedPhoneNumbers([])
      setError('')
      
    } catch (err) {
      console.error('Error updating campaign:', err)
      setError('Failed to update campaign.')
    } finally {
      setLoading(false)
    }
  }

  // Open edit modal
  const handleEditCampaign = (campaign: Campaign) => {
    setEditingCampaign(campaign)
    setEditCampaignGoal(campaign.goal || '')
    setEditCampaignRoadmap(campaign.roadmap || '')
    
    // Convert start_date to datetime-local format
    if (campaign.start_date) {
      try {
        const date = new Date(campaign.start_date)
        if (!isNaN(date.getTime())) {
          // Format as YYYY-MM-DDTHH:mm for datetime-local input
          const year = date.getFullYear()
          const month = String(date.getMonth() + 1).padStart(2, '0')
          const day = String(date.getDate()).padStart(2, '0')
          const hours = String(date.getHours()).padStart(2, '0')
          const minutes = String(date.getMinutes()).padStart(2, '0')
          setEditCampaignStartDate(`${year}-${month}-${day}T${hours}:${minutes}`)
        }
      } catch (e) {
        console.warn('Failed to parse start_date:', e)
      }
    }
    
    setEditSelectedPhoneNumbers(campaign.phone_numbers || [])
    setShowEditCampaignModal(true)
    setError('')
  }

  const handleStartCalling = async (campaign: Campaign) => {
    console.log('Starting calling for campaign:', campaign.batch_id)
    try {
      const res = await fetch("https://n8n.srv1004057.hstgr.cloud/webhook/mood_callAll", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          batch_id: campaign.batch_id
        }),
      });

      const data = await res.json();
      console.log("Response from n8n:", data);
      
      // Show success message
      if (res.ok) {
        setError('')
        setShowStartCallingSuccessModal(true)
      } else {
        setError('Failed to start campaign')
      }
    } catch (err) {
      console.error("Error starting calls:", err);
      setError('Network error while starting campaign')
    }
  }

  // Add new simple lead (name + number only)
  const handleAddSimpleLead = async () => {
    if (!callName.trim() || !callNumber.trim()) return;
  
    const bodyToSend = {
      name: callName.trim(),
      number: callNumber.trim(),
    };
    const token = localStorage.getItem("token")
  
    try {
      const res = await fetch(`${API_BASE_URL}/airtable/save_clients`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          auth :`Bearer ${token}`
        },
        body: JSON.stringify(bodyToSend),
      });
  
      const data = await res.json();
      console.log("Response from backend:", data);

      // إذا كان الرقم موجود مسبقاً (400 Bad Request)
      if (res.status === 400) {
        setShowDuplicateModal(true);
        return; // لا نضيف الرقم للواجهة ولا نمسح الحقول
      }

      // إذا نجح الحفظ
      if (res.ok && data?.id) {
        const next: SimpleLead = {
          id: data.id,
          name: callName.trim(),
          number: callNumber.trim(),
        }
        setSimpleLeads((prev) => [next, ...prev]);
        setCallName("");
        setCallNumber("");
      }
    } catch (err) {
      console.error("Error saving lead:", err);
    }
  };

  const handleDelete = async (recordId: string) => {
    if (!recordId) return
    const token = localStorage.getItem("token")

    try {
      const res = await fetch(
        `${API_BASE_URL}/airtable/delete_client/${recordId}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            auth: `Bearer ${token}`,
          },
        }
      )

      if (!res.ok) {
        console.error("Delete failed with status", res.status)
        return
      }

      // حذف من الواجهة، ثم إعادة الجلب لضمان التطابق مع Airtable
      setSimpleLeads((prev) => prev.filter((lead) => lead.id !== recordId))
      const refresh = await fetch(`${API_BASE_URL}/airtable/getclients`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          auth: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      })
      if (refresh.ok) {
        const refreshData = await refresh.json()
        const refreshed: SimpleLead[] = (refreshData.records || []).map((r: any) => ({
          id: r.id,
          name: r.fields.Name,
          number: r.fields.Number,
        }))
        setSimpleLeads(refreshed)
      }
    } catch (err) {
      console.error("Error deleting client:", err)
    }
  };

  // Placeholder call handlers (later connect to real telephony)
 
    const handleCallLead = async (lead: SimpleLead) => {
  console.log("Calling lead:", lead);

  try {
    const res = await fetch("https://n8n.srv1004057.hstgr.cloud/webhook/mood_callone", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(lead), // إرسال بيانات lead كما هي
    });

    const data = await res.json();
    console.log("Response from n8n:", data);
  } catch (err) {
    console.error("Error calling lead:", err);
  }
};
 

  // Calculate estimated time for campaign
  // First batch = 5 minutes, each additional batch = 10 seconds
  const calculateEstimatedTime = (totalLeads: number) => {
    const LEADS_PER_BATCH = 2
    const FIRST_BATCH_DURATION_SECONDS = 5 * 60 // 5 minutes = 300 seconds
    const ADDITIONAL_BATCH_DURATION_SECONDS = 10 // 10 seconds for each additional batch
    
    const numberOfBatches = Math.ceil(totalLeads / LEADS_PER_BATCH)
    
    if (numberOfBatches === 0) {
      return { minutes: 0, seconds: 0, totalSeconds: 0 }
    }
    
    // First batch = 5 minutes, each additional batch = 10 seconds
    const totalTimeSeconds = FIRST_BATCH_DURATION_SECONDS + ((numberOfBatches - 1) * ADDITIONAL_BATCH_DURATION_SECONDS)
    
    const minutes = Math.floor(totalTimeSeconds / 60)
    const seconds = totalTimeSeconds % 60
    
    return { minutes, seconds, totalSeconds: totalTimeSeconds }
  }

  const handleCallAll = () => {
    // Open modal instead of calling API directly
    setShowCallAllModal(true)
  }


  // Validate phone number format
  const validatePhoneNumber = (phone: string): boolean => {
    // Remove spaces and dashes
    const cleaned = phone.replace(/[\s-]/g, '')
    // Check if it starts with + and has digits, or just has digits
    const phoneRegex = /^\+?[1-9]\d{7,14}$/
    return phoneRegex.test(cleaned)
  }

  const handleCreateCampaign = async () => {
    // Validate required fields
    if (!campaignGoal.trim()) {
      setError('Please enter the goal of the campaign')
      return
    }
    if (!campaignRoadmap.trim()) {
      setError('Please enter the roadmap of the campaign')
      return
    }
    if (!campaignStartDate) {
      setError('Please select a start date')
      return
    }

    setError('')
    setIsCreatingCampaign(true)

    try {
      const token = localStorage.getItem('token')

      // Format start date to ISO string
      const startDateISO = new Date(campaignStartDate).toISOString()

      if (phoneInputMethod === 'excel') {
        // رفع Excel
        if (!excelFile) {
          setError('Please select an Excel file')
          setIsCreatingCampaign(false)
          return
        }

        // Calculate estimated time - سنستخدم رقم تقديري (100 رقم = 5 دقائق)
        const estimatedCount = 100 // تقدير أولي
        const { totalSeconds } = calculateEstimatedTime(estimatedCount)

        const formData = new FormData()
        formData.append('file', excelFile)
        formData.append('goal', campaignGoal.trim())
        formData.append('roadmap', campaignRoadmap.trim())
        formData.append('start_date', startDateISO)
        formData.append('estimated_time_seconds', totalSeconds.toString())

        const res = await fetch(`${API_BASE_URL}/airtable/create_batch_with_excel`, {
          method: 'POST',
          headers: {
            auth: `Bearer ${token}`,
          },
          body: formData,
        })

        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          const errorMsg = data?.detail || 'Failed to create campaign'
          setError(errorMsg)
          console.error('Failed to create batch with Excel:', data)
          setIsCreatingCampaign(false)
          return
        }

        const data = await res.json()
        console.log('Campaign created successfully with Excel:', data)
        
        // Reset form and close modal
        setCampaignGoal('')
        setCampaignRoadmap('')
        setCampaignStartDate('')
        setSelectedPhoneNumbers([])
        setExcelFile(null)
        setPhoneInputMethod('manual')
        setShowCallAllModal(false)
        setError('')
        setIsCreatingCampaign(false)
        
        // Show success modal with summary
        if (data.summary) {
          setUploadResult({
            total: data.summary.total_rows || 0,
            success: (data.summary.added_to_campaign_only || 0) + (data.summary.added_as_new_clients || 0),
            failed: data.summary.errors || 0,
            details: data.details || []
          })
          setShowUploadResultModal(true)
        } else {
          setShowCampaignSuccessModal(true)
        }
      } else {
        // الطريقة اليدوية
        if (selectedPhoneNumbers.length === 0) {
          setError('Please select at least one phone number')
          setIsCreatingCampaign(false)
          return
        }
        if (selectedPhoneNumbers.some((n) => !validatePhoneNumber(n))) {
          setError('Please enter valid phone numbers')
          setIsCreatingCampaign(false)
          return
        }

        // Calculate estimated time based on selected leads
        const selectedLeadsCount = selectedPhoneNumbers.length || 1
        const { totalSeconds } = calculateEstimatedTime(selectedLeadsCount)

        const payload = {
          goal: campaignGoal.trim(),
          roadmap: campaignRoadmap.trim(),
          start_date: startDateISO,
          phone_numbers: selectedPhoneNumbers,
          estimated_time_seconds: totalSeconds,
        }

        const res = await fetch(`${API_BASE_URL}/airtable/create_batch`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            auth: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        })

        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          const errorMsg = data?.detail || 'Failed to create campaign'
          setError(errorMsg)
          console.error('Failed to create batch:', data)
          setIsCreatingCampaign(false)
          return
        }

        const data = await res.json()
        console.log('Campaign created successfully:', data)
        
        // Reset form and close modal
        setCampaignGoal('')
        setCampaignRoadmap('')
        setCampaignStartDate('')
        setSelectedPhoneNumbers([])
        setShowCallAllModal(false)
        setError('')
        setIsCreatingCampaign(false)
        
        // Show success modal
        setShowCampaignSuccessModal(true)
      }
    } catch (err) {
      console.error('Error creating campaign:', err)
      setError('Network error while creating campaign')
      setIsCreatingCampaign(false)
    }
  }

  // CSV/Excel upload for bulk numbers using bulk_upload API
  const handleCsvUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validate file type
    const validExtensions = ['.csv', '.xls', '.xlsx']
    const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'))
    if (!validExtensions.includes(fileExtension)) {
      setError('Please upload a CSV or Excel file (.csv, .xls, .xlsx)')
      event.target.value = ''
      return
    }

    setIsUploading(true)
    setError('')

    const token = localStorage.getItem("token")
    const formData = new FormData()
    formData.append('file', file)

    try {
      const res = await fetch(`${API_BASE_URL}/airtable/bulk_upload`, {
        method: 'POST',
        headers: {
          auth: `Bearer ${token}`
        },
        body: formData,
      })

      if (res.status === 401) {
        localStorage.removeItem("token")
        setView("login")
        setIsUploading(false)
        event.target.value = ''
        return
      }

      const data = await res.json()

      if (!res.ok) {
        setError(data?.detail || 'Failed to upload file')
        setIsUploading(false)
        event.target.value = ''
        return
      }

      // Store upload results
      setUploadResult(data)
      setShowUploadResultModal(true)

      // Refresh the leads list to show newly added leads
      if (data.success > 0) {
        // Fetch updated leads list
        const refreshRes = await fetch(`${API_BASE_URL}/airtable/getclients`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            auth: `Bearer ${token}`
          },
          body: JSON.stringify({}),
        })

        if (refreshRes.ok) {
          const refreshData = await refreshRes.json()
          const refreshed: SimpleLead[] = (refreshData.records || []).map((r: any) => ({
            id: r.id,
            name: r.fields.Name,
            number: r.fields.Number,
          }))
          setSimpleLeads(refreshed)
        }
      }
    } catch (err) {
      console.error('Error uploading file:', err)
      setError('Network error while uploading file')
    } finally {
      setIsUploading(false)
      // allow choosing same file again
      event.target.value = ''
    }
  }

  // DASHBOARD VIEW
  if (view === 'dashboard') {
    return (
      <div className="dashboard-root table-focused">
        <div style={{
          width: '100%',
          position: 'sticky',
          top: 0,
          zIndex: 50,
          background: 'rgba(10, 10, 15, 0.9)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid rgba(148, 163, 184, 0.08)',
          padding: '0.75rem clamp(1.5rem, 4vw, 5rem)',
          boxShadow: '0 1px 12px rgba(0, 0, 0, 0.15)'
        }}>
          <header className="dashboard-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <button
                className="menu-toggle-btn"
                onClick={() => setShowSidebar(!showSidebar)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '0.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.25rem',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <span style={{
                  width: '20px',
                  height: '2px',
                  background: '#e5e7eb',
                  borderRadius: '2px',
                  transition: 'all 0.3s ease'
                }}></span>
                <span style={{
                  width: '20px',
                  height: '2px',
                  background: '#e5e7eb',
                  borderRadius: '2px',
                  transition: 'all 0.3s ease'
                }}></span>
                <span style={{
                  width: '20px',
                  height: '2px',
                  background: '#e5e7eb',
                  borderRadius: '2px',
                  transition: 'all 0.3s ease'
                }}></span>
              </button>
              <div className="brand-logo-row">
                <img src="/mood-events-logo.png" alt="Mood Events logo" className="brand-logo" />
                <span className="brand-name">Mood Events</span>
              </div>
            </div>

            <button
              className="ghost-btn"
              onClick={() => {
                localStorage.removeItem("token")
                setView("login")
              }}
            >
              Sign out
            </button>
          </header>

        </div>

        {/* Sidebar */}
        <div 
          className={`sidebar-overlay ${showSidebar ? 'active' : ''}`}
          onClick={() => setShowSidebar(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            zIndex: 60,
            opacity: showSidebar ? 1 : 0,
            visibility: showSidebar ? 'visible' : 'hidden',
            transition: 'opacity 0.3s ease, visibility 0.3s ease',
            pointerEvents: showSidebar ? 'auto' : 'none'
          }}
        >
          <div 
            className={`sidebar ${showSidebar ? 'active' : ''}`}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              left: 0,
              top: 0,
              bottom: 0,
              width: '280px',
              background: 'rgba(15, 23, 42, 0.98)',
              backdropFilter: 'blur(20px)',
              borderRight: '1px solid rgba(148, 163, 184, 0.1)',
              padding: '2rem 0',
              transform: showSidebar ? 'translateX(0)' : 'translateX(-100%)',
              transition: 'transform 0.3s ease',
              zIndex: 61,
              boxShadow: '4px 0 24px rgba(0, 0, 0, 0.3)',
              overflowY: 'auto'
            }}
          >
            <div style={{ padding: '0 1.5rem', marginBottom: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: '#f9fafb' }}>Menu</h3>
                <button
                  onClick={() => setShowSidebar(false)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#9ca3af',
                    cursor: 'pointer',
                    fontSize: '1.5rem',
                    padding: '0.25rem',
                    lineHeight: 1
                  }}
                >
                  ×
                </button>
              </div>
            </div>
            
            <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '0 1.5rem' }}>
              <div style={{ marginBottom: '1rem' }}>
                <h4 style={{ 
                  margin: '0 0 0.75rem 0', 
                  fontSize: '0.75rem', 
                  fontWeight: 600, 
                  color: '#6b7280',
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em'
                }}>Navigation</h4>
                <button
                  className={`sidebar-item ${dashboardView === 'call' ? 'active' : ''}`}
                  onClick={() => {
                    setDashboardView('call')
                    setShowSidebar(false)
                  }}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    background: dashboardView === 'call' ? 'rgba(236, 72, 153, 0.15)' : 'transparent',
                    border: 'none',
                    borderRadius: '0.5rem',
                    color: dashboardView === 'call' ? '#ec4899' : '#e5e7eb',
                    fontSize: '0.95rem',
                    fontWeight: dashboardView === 'call' ? 600 : 500,
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  Call page
                </button>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <h4 style={{ 
                  margin: '0 0 0.75rem 0', 
                  fontSize: '0.75rem', 
                  fontWeight: 600, 
                  color: '#6b7280',
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em'
                }}>Reports</h4>
                <button
                  className={`sidebar-item ${dashboardView === 'signals' ? 'active' : ''}`}
                  onClick={() => {
                    setDashboardView('signals')
                    setShowSidebar(false)
                  }}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    background: dashboardView === 'signals' ? 'rgba(236, 72, 153, 0.15)' : 'transparent',
                    border: 'none',
                    borderRadius: '0.5rem',
                    color: dashboardView === 'signals' ? '#ec4899' : '#e5e7eb',
                    fontSize: '0.95rem',
                    fontWeight: dashboardView === 'signals' ? 600 : 500,
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  Latest signals
                </button>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <h4 style={{ 
                  margin: '0 0 0.75rem 0', 
                  fontSize: '0.75rem', 
                  fontWeight: 600, 
                  color: '#6b7280',
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em'
                }}>Campaigns</h4>
                <button
                  className={`sidebar-item ${dashboardView === 'campaigns' ? 'active' : ''}`}
                  onClick={() => {
                    setDashboardView('campaigns')
                    setShowSidebar(false)
                  }}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    background: dashboardView === 'campaigns' ? 'rgba(236, 72, 153, 0.15)' : 'transparent',
                    border: 'none',
                    borderRadius: '0.5rem',
                    color: dashboardView === 'campaigns' ? '#ec4899' : '#e5e7eb',
                    fontSize: '0.95rem',
                    fontWeight: dashboardView === 'campaigns' ? 600 : 500,
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  Campaigns
                </button>
              </div>
            </nav>
          </div>
        </div>

        {dashboardView === 'call' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', width: '100%' }}>
            {/* Call page: form + table */}
            <section className="dashboard-card quick-lead-card">
              <div className="table-header">
                <div>
                  <h2>Add new number</h2>
                  <p>Enter a name and phone number, then call them directly.</p>
                </div>
              </div>

              <div className="quick-lead-form">
                <div className="field">
                  <label>Full name</label>
                  <input
                    type="text"
                    placeholder="John Doe"
                    value={callName}
                    onChange={(e) => setCallName(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Phone number</label>
                  <input
                    type="tel"
                    placeholder="+966 5x xxx xxxx"
                    value={callNumber}
                    onChange={(e) => setCallNumber(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="primary-btn"
                  onClick={handleAddSimpleLead}
                >
                  Save
                </button>
              </div>
            </section>

            {/* CSV upload section */}
            <section className="dashboard-card csv-card">
              <div className="table-header">
                <div>
                  <h2>Import from CSV / Excel</h2>
                  <p>Upload a CSV file with two columns: name,number. Each row will be saved automatically.</p>
                </div>
              </div>
              <div className="csv-upload-row">
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleCsvUpload}
                  disabled={isUploading}
                  style={{
                    padding: '0.5rem',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    color: '#f9fafb',
                    cursor: isUploading ? 'not-allowed' : 'pointer',
                    opacity: isUploading ? 0.6 : 1
                  }}
                />
                {isUploading && (
                  <div style={{ marginTop: '0.5rem', color: '#fbbf24', fontSize: '0.9rem' }}>
                    Uploading and processing file...
                  </div>
                )}
                {error && (
                  <div style={{ marginTop: '0.5rem', color: '#ef4444', fontSize: '0.9rem' }}>
                    {error}
                  </div>
                )}
                <span className="csv-hint" style={{ marginTop: '0.5rem', display: 'block', fontSize: '0.9rem', color: '#94a3b8' }}>
                  Example format: Name,Number<br />
                  John Doe,+966501234567<br />
                  Jane Smith,+966502345678
                </span>
              </div>
            </section>

            <section className="dashboard-card data-table">
              <div className="table-header">
                <div>
                  <h2>Saved numbers</h2>
                  <p>Numbers added manually. Name and phone only.</p>
                </div>
              </div>

              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Number</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {simpleLeads.map((lead, index) => (
                      <tr
                        className="table-row"
                        key={lead.number + index}
                        style={{ '--row-index': index } as CSSProperties}
                      >
                        <td>
                          <strong>{lead.name}</strong>
                        </td>
                        <td>
                          <span className="muted">{lead.number}</span>
                        </td>
                        <td className="call-cell">
                          <button
                            type="button"
                            className="ghost-btn small"
                            onClick={() => handleCallLead(lead)}
                          >
                            Call
                          </button>
                          <button
                            type="button"
                            className="ghost-btn small"
                            style={{ marginLeft: '8px', color: 'red', borderColor: 'rgba(248,113,113,0.6)' }}
                            onClick={() => handleDelete(lead.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {simpleLeads.length > 0 && (
                <div className="call-all-row">
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={handleCallAll}
                  >
                    Create Campaign
                  </button>
                </div>
              )}
            </section>

            {/* Duplicate Number Modal */}
            {showDuplicateModal && (
              <div className="modal-overlay" onClick={() => setShowDuplicateModal(false)}>
                <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                  <div className="modal-header">
                    <h2>Number Already Exists</h2>
                    <button 
                      className="modal-close"
                      onClick={() => setShowDuplicateModal(false)}
                    >
                      ×
                    </button>
                  </div>
                  <div className="modal-body">
                    <p style={{ margin: 0, fontSize: '1rem', color: '#f9fafb' }}>
                      The number <strong>{callNumber}</strong> already exists in the database.
                      <br />
                      Please use a different number.
                    </p>
                  </div>
                  <div className="modal-footer">
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={() => setShowDuplicateModal(false)}
                    >
                      OK
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Create Campaign Modal */}
            {showCallAllModal && (
              <Modal 
                onClose={() => {
                  setShowCallAllModal(false)
                  setError('')
                  setCampaignGoal('')
                  setCampaignRoadmap('')
                  setCampaignStartDate('')
                  setSelectedPhoneNumbers([])
                  setExcelFile(null)
                  setPhoneInputMethod('manual')
                  setIsCreatingCampaign(false)
                }}
                maxWidth="700px"
                maxHeight="90vh"
              >
                  <div className="modal-header">
                    <h2>Create Campaign</h2>
                    <button 
                      className="modal-close"
                      onClick={() => {
                        setShowCallAllModal(false)
                        setError('')
                        setCampaignGoal('')
                        setCampaignRoadmap('')
                        setCampaignStartDate('')
                        setSelectedPhoneNumbers([])
                        setExcelFile(null)
                        setPhoneInputMethod('manual')
                        setIsCreatingCampaign(false)
                      }}
                    >
                      ×
                    </button>
                  </div>
                  <div className="modal-body">
                    {error && (
                      <div style={{
                        padding: '0.75rem 1rem',
                        backgroundColor: 'rgba(239, 68, 68, 0.2)',
                        border: '1px solid rgba(239, 68, 68, 0.4)',
                        borderRadius: '0.5rem',
                        color: '#fca5a5',
                        fontSize: '0.9rem',
                        marginBottom: '1rem'
                      }}>
                        {error}
                      </div>
                    )}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <label style={{ fontSize: '0.9rem', color: '#e2e8f0', fontWeight: 500 }}>
                          Goal of the campaign *
                        </label>
                        <input
                          type="text"
                          value={campaignGoal}
                          onChange={(e) => setCampaignGoal(e.target.value)}
                          placeholder="Example: Book 20 qualified meetings for the sales team"
                          style={{
                            padding: '0.5rem 0.75rem',
                            borderRadius: '0.5rem',
                            border: '1px solid rgba(148, 163, 184, 0.5)',
                            backgroundColor: 'rgba(15, 23, 42, 0.8)',
                            color: '#f9fafb',
                            fontSize: '0.9rem',
                            outline: 'none',
                          }}
                        />
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <label style={{ fontSize: '0.9rem', color: '#e2e8f0', fontWeight: 500 }}>
                          The roadmap of the campaign *
                        </label>
                        <textarea
                          value={campaignRoadmap}
                          onChange={(e) => setCampaignRoadmap(e.target.value)}
                          placeholder="Example: 1) Warm-up intro, 2) Qualify lead, 3) Present main offer, 4) Handle objections, 5) Schedule follow-up call..."
                          rows={4}
                          style={{
                            padding: '0.5rem 0.75rem',
                            borderRadius: '0.5rem',
                            border: '1px solid rgba(148, 163, 184, 0.5)',
                            backgroundColor: 'rgba(15, 23, 42, 0.8)',
                            color: '#f9fafb',
                            fontSize: '0.9rem',
                            outline: 'none',
                            resize: 'vertical',
                          }}
                        />
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <label style={{ fontSize: '0.9rem', color: '#e2e8f0', fontWeight: 500 }}>
                          Campaign start date *
                        </label>
                        <input
                          type="datetime-local"
                          value={campaignStartDate}
                          step="3600"
                          onChange={(e) => {
                            const value = e.target.value
                            if (value) {
                              // Set minutes to 00
                              const dateTime = new Date(value)
                              dateTime.setMinutes(0)
                              dateTime.setSeconds(0)
                              const year = dateTime.getFullYear()
                              const month = String(dateTime.getMonth() + 1).padStart(2, '0')
                              const day = String(dateTime.getDate()).padStart(2, '0')
                              const hours = String(dateTime.getHours()).padStart(2, '0')
                              setCampaignStartDate(`${year}-${month}-${day}T${hours}:00`)
                            } else {
                              setCampaignStartDate('')
                            }
                          }}
                          style={{
                            padding: '0.5rem 0.75rem',
                            borderRadius: '0.5rem',
                            border: '1px solid rgba(148, 163, 184, 0.5)',
                            backgroundColor: 'rgba(15, 23, 42, 0.8)',
                            color: '#f9fafb',
                            fontSize: '0.9rem',
                            outline: 'none',
                          }}
                        />
                      </div>

                      {campaignStartDate && (() => {
                        const startDate = new Date(campaignStartDate)
                        const leadCountForEstimate = selectedPhoneNumbers.length || simpleLeads.length
                        const { totalSeconds } = calculateEstimatedTime(leadCountForEstimate)
                        const endDate = new Date(startDate.getTime() + totalSeconds * 1000)
                        
                        return (
                          <div style={{ 
                            padding: '0.75rem', 
                            backgroundColor: 'rgba(148, 163, 184, 0.1)', 
                            borderRadius: '0.5rem',
                            fontSize: '0.9rem',
                            color: '#cbd5e1'
                          }}>
                            <strong style={{ color: '#e2e8f0' }}>End date (auto-calculated):</strong>{' '}
                            {endDate.toLocaleString('en-US', { 
                              year: 'numeric', 
                              month: 'short', 
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </div>
                        )
                      })()}

                      {/* Phone Number Input Method Selection */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <label style={{ fontSize: '0.9rem', color: '#e2e8f0', fontWeight: 500 }}>
                          Add phone numbers *
                        </label>
                        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                          <button
                            type="button"
                            onClick={() => {
                              setPhoneInputMethod('manual')
                              setExcelFile(null)
                            }}
                            style={{
                              flex: 1,
                              padding: '0.5rem',
                              borderRadius: '0.5rem',
                              border: '2px solid',
                              borderColor: phoneInputMethod === 'manual' ? '#d97706' : 'rgba(148, 163, 184, 0.3)',
                              backgroundColor: phoneInputMethod === 'manual' ? 'rgba(217, 119, 6, 0.2)' : 'rgba(15, 23, 42, 0.6)',
                              color: '#f9fafb',
                              cursor: 'pointer',
                              fontSize: '0.9rem',
                              fontWeight: phoneInputMethod === 'manual' ? 600 : 400,
                              transition: 'all 0.2s ease',
                            }}
                          >
                            Manual Selection
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPhoneInputMethod('excel')
                              setSelectedPhoneNumbers([])
                            }}
                            style={{
                              flex: 1,
                              padding: '0.5rem',
                              borderRadius: '0.5rem',
                              border: '2px solid',
                              borderColor: phoneInputMethod === 'excel' ? '#d97706' : 'rgba(148, 163, 184, 0.3)',
                              backgroundColor: phoneInputMethod === 'excel' ? 'rgba(217, 119, 6, 0.2)' : 'rgba(15, 23, 42, 0.6)',
                              color: '#f9fafb',
                              cursor: 'pointer',
                              fontSize: '0.9rem',
                              fontWeight: phoneInputMethod === 'excel' ? 600 : 400,
                              transition: 'all 0.2s ease',
                            }}
                          >
                            Upload Excel
                          </button>
                        </div>
                      </div>

                      {/* Excel Upload Section */}
                      {phoneInputMethod === 'excel' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          <label style={{ fontSize: '0.9rem', color: '#e2e8f0', fontWeight: 500 }}>
                            Upload Excel/CSV File *
                          </label>
                          <div style={{
                            padding: '1rem',
                            border: '2px dashed rgba(148, 163, 184, 0.3)',
                            borderRadius: '0.5rem',
                            backgroundColor: 'rgba(15, 23, 42, 0.6)',
                            textAlign: 'center',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                          }}
                          onDragOver={(e) => {
                            e.preventDefault()
                            e.currentTarget.style.borderColor = '#d97706'
                            e.currentTarget.style.backgroundColor = 'rgba(217, 119, 6, 0.1)'
                          }}
                          onDragLeave={(e) => {
                            e.preventDefault()
                            e.currentTarget.style.borderColor = 'rgba(148, 163, 184, 0.3)'
                            e.currentTarget.style.backgroundColor = 'rgba(15, 23, 42, 0.6)'
                          }}
                          onDrop={(e) => {
                            e.preventDefault()
                            e.currentTarget.style.borderColor = 'rgba(148, 163, 184, 0.3)'
                            e.currentTarget.style.backgroundColor = 'rgba(15, 23, 42, 0.6)'
                            const file = e.dataTransfer.files[0]
                            if (file && (file.name.endsWith('.xlsx') || file.name.endsWith('.xls') || file.name.endsWith('.csv'))) {
                              setExcelFile(file)
                              setError('')
                            } else {
                              setError('Please select a valid Excel or CSV file')
                            }
                          }}
                          >
                            <input
                              type="file"
                              accept=".xlsx,.xls,.csv"
                              onChange={(e) => {
                                const file = e.target.files?.[0]
                                if (file) {
                                  setExcelFile(file)
                                  setError('')
                                }
                              }}
                              style={{ display: 'none' }}
                              id="excel-file-input"
                            />
                            <label
                              htmlFor="excel-file-input"
                              style={{
                                cursor: 'pointer',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: '0.5rem',
                              }}
                            >
                              {excelFile ? (
                                <>
                                  <div style={{ color: '#10b981', fontSize: '1.5rem' }}>✓</div>
                                  <div style={{ color: '#10b981', fontWeight: 600 }}>
                                    {excelFile.name}
                                  </div>
                                  <div style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
                                    Click to change file
                                  </div>
                                </>
                              ) : (
                                <>
                                  <div style={{ fontSize: '2rem' }}>📄</div>
                                  <div style={{ color: '#e2e8f0', fontWeight: 500 }}>
                                    Click to upload or drag and drop
                                  </div>
                                  <div style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
                                    Excel (.xlsx, .xls) or CSV files only
                                  </div>
                                  <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.5rem' }}>
                                    File must contain 'number' column (and optionally 'name' column)
                                  </div>
                                </>
                              )}
                            </label>
                          </div>
                        </div>
                      )}

                      {/* Manual Selection Section */}
                      {phoneInputMethod === 'manual' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <label style={{ fontSize: '0.9rem', color: '#e2e8f0', fontWeight: 500 }}>
                          Select phone numbers *
                        </label>
                        <div style={{
                          maxHeight: '200px',
                          overflowY: 'auto',
                          border: '1px solid rgba(148, 163, 184, 0.3)',
                          borderRadius: '0.5rem',
                          backgroundColor: 'rgba(15, 23, 42, 0.6)',
                          padding: '0.5rem'
                        }}>
                          {simpleLeads.length === 0 ? (
                            <div style={{ padding: '1rem', textAlign: 'center', color: '#94a3b8' }}>
                              No clients available
                            </div>
                          ) : (
                            simpleLeads.map((lead) => (
                              <div
                                key={lead.id}
                                onClick={() => {
                                  if (!validatePhoneNumber(lead.number)) {
                                    setError(`Invalid phone number format: ${lead.number}`)
                                    return
                                  }
                                  setSelectedPhoneNumbers((prev) => {
                                    if (prev.includes(lead.number)) {
                                      return prev.filter((n) => n !== lead.number)
                                    }
                                    return [...prev, lead.number]
                                  })
                                  setError('')
                                }}
                                style={{
                                  padding: '0.75rem',
                                  marginBottom: '0.25rem',
                                  borderRadius: '0.5rem',
                                  cursor: 'pointer',
                                  backgroundColor: selectedPhoneNumbers.includes(lead.number) 
                                    ? 'rgba(217, 119, 6, 0.3)' 
                                    : 'rgba(30, 41, 59, 0.4)',
                                  border: selectedPhoneNumbers.includes(lead.number)
                                    ? '2px solid rgba(217, 119, 6, 0.6)'
                                    : '1px solid rgba(148, 163, 184, 0.2)',
                                  transition: 'all 0.2s ease',
                                }}
                                onMouseEnter={(e) => {
                                  if (!selectedPhoneNumbers.includes(lead.number)) {
                                    e.currentTarget.style.backgroundColor = 'rgba(30, 41, 59, 0.6)'
                                  }
                                }}
                                onMouseLeave={(e) => {
                                  if (!selectedPhoneNumbers.includes(lead.number)) {
                                    e.currentTarget.style.backgroundColor = 'rgba(30, 41, 59, 0.4)'
                                  }
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                  <div style={{
                                    width: '20px',
                                    height: '20px',
                                    borderRadius: '50%',
                                    border: '2px solid',
                                    borderColor: selectedPhoneNumbers.includes(lead.number) ? '#d97706' : 'rgba(148, 163, 184, 0.5)',
                                    backgroundColor: selectedPhoneNumbers.includes(lead.number) ? '#d97706' : 'transparent',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0
                                  }}>
                                    {selectedPhoneNumbers.includes(lead.number) && (
                                      <span style={{ color: '#fff', fontSize: '12px' }}>✓</span>
                                    )}
                                  </div>
                                  <div style={{ flex: 1 }}>
                                    <div style={{ fontWeight: 600, color: '#f9fafb', marginBottom: '0.25rem' }}>
                                      {lead.name}
                                    </div>
                                    <div style={{ fontSize: '0.85rem', color: '#94a3b8', fontFamily: 'monospace' }}>
                                      {lead.number}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                      )}
                    </div>
                  </div>
                  <div
                    className="modal-footer"
                    style={{
                      display: 'flex',
                      gap: '0.5rem',
                      justifyContent: 'flex-end',
                      alignItems: 'center',
                    }}
                  >
                    <button
                      type="button"
                      className="ghost-btn"
                      onClick={() => {
                        setShowCallAllModal(false)
                        setError('')
                        setCampaignGoal('')
                        setCampaignRoadmap('')
                        setCampaignStartDate('')
                        setSelectedPhoneNumbers([])
                        setExcelFile(null)
                        setPhoneInputMethod('manual')
                        setIsCreatingCampaign(false)
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={handleCreateCampaign}
                      disabled={isCreatingCampaign}
                      style={{
                        opacity: isCreatingCampaign ? 0.6 : 1,
                        cursor: isCreatingCampaign ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {isCreatingCampaign ? 'Creating...' : 'Create'}
                    </button>
                  </div>
              </Modal>
            )}

            {/* Campaign Success Modal */}
            {showCampaignSuccessModal && (
              <div className="modal-overlay" onClick={() => setShowCampaignSuccessModal(false)}>
                <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px' }}>
                  <div className="modal-header">
                    <h2>Campaign Created Successfully</h2>
                    <button 
                      className="modal-close"
                      onClick={() => setShowCampaignSuccessModal(false)}
                    >
                      ×
                    </button>
                  </div>
                  <div className="modal-body">
                    <div style={{ 
                      display: 'flex', 
                      flexDirection: 'column', 
                      alignItems: 'center',
                      gap: '1.5rem',
                      padding: '1rem 0'
                    }}>
                      <div style={{
                        width: '80px',
                        height: '80px',
                        borderRadius: '50%',
                        backgroundColor: 'rgba(34, 197, 94, 0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '3px solid rgba(34, 197, 94, 0.4)'
                      }}>
                        <svg 
                          width="48" 
                          height="48" 
                          viewBox="0 0 24 24" 
                          fill="none" 
                          stroke="#22c55e" 
                          strokeWidth="3" 
                          strokeLinecap="round" 
                          strokeLinejoin="round"
                        >
                          <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <p style={{ 
                          margin: 0, 
                          fontSize: '1.1rem', 
                          color: '#f9fafb',
                          fontWeight: 500,
                          marginBottom: '0.5rem'
                        }}>
                          Your campaign has been created successfully!
                        </p>
                        <p style={{ 
                          margin: 0, 
                          fontSize: '0.9rem', 
                          color: '#94a3b8',
                          lineHeight: '1.5'
                        }}>
                          The campaign details have been saved to Airtable.
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={() => setShowCampaignSuccessModal(false)}
                      style={{ width: '100%' }}
                    >
                      OK
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Start Calling Success Modal */}
            {showStartCallingSuccessModal && (
              <div className="modal-overlay" onClick={() => setShowStartCallingSuccessModal(false)}>
                <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px' }}>
                  <div className="modal-header">
                    <h2>Campaign Started Successfully</h2>
                    <button 
                      className="modal-close"
                      onClick={() => setShowStartCallingSuccessModal(false)}
                    >
                      ×
                    </button>
                  </div>
                  <div className="modal-body">
                    <div style={{ 
                      display: 'flex', 
                      flexDirection: 'column', 
                      alignItems: 'center',
                      gap: '1.5rem',
                      padding: '1rem 0'
                    }}>
                      <div style={{
                        width: '80px',
                        height: '80px',
                        borderRadius: '50%',
                        backgroundColor: 'rgba(34, 197, 94, 0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '3px solid rgba(34, 197, 94, 0.4)'
                      }}>
                        <svg 
                          width="48" 
                          height="48" 
                          viewBox="0 0 24 24" 
                          fill="none" 
                          stroke="#22c55e" 
                          strokeWidth="3" 
                          strokeLinecap="round" 
                          strokeLinejoin="round"
                        >
                          <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <p style={{ 
                          margin: 0, 
                          fontSize: '1.1rem', 
                          color: '#f9fafb',
                          fontWeight: 500,
                          marginBottom: '0.5rem'
                        }}>
                          Campaign Started Successfully!
                        </p>
                        <p style={{ 
                          margin: 0, 
                          fontSize: '0.9rem', 
                          color: '#94a3b8',
                          lineHeight: '1.5'
                        }}>
                          The request to start calling has been sent to the system.
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={() => setShowStartCallingSuccessModal(false)}
                      style={{ width: '100%' }}
                    >
                      OK
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Upload Result Modal */}
            {showUploadResultModal && uploadResult && (
              <div className="modal-overlay" onClick={() => setShowUploadResultModal(false)}>
                <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px', maxHeight: '80vh', overflowY: 'auto' }}>
                  <div className="modal-header">
                    <h2>Upload Results</h2>
                    <button 
                      className="modal-close"
                      onClick={() => setShowUploadResultModal(false)}
                    >
                      ×
                    </button>
                  </div>
                  <div className="modal-body">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                        <div style={{ flex: 1, minWidth: '120px', padding: '0.75rem', backgroundColor: 'rgba(15, 23, 42, 0.6)', borderRadius: '0.5rem' }}>
                          <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.25rem' }}>Total</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: 600, color: '#f9fafb' }}>{uploadResult.total}</div>
                        </div>
                        <div style={{ flex: 1, minWidth: '120px', padding: '0.75rem', backgroundColor: 'rgba(34, 197, 94, 0.2)', borderRadius: '0.5rem' }}>
                          <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.25rem' }}>Success</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: 600, color: '#22c55e' }}>{uploadResult.success}</div>
                        </div>
                        <div style={{ flex: 1, minWidth: '120px', padding: '0.75rem', backgroundColor: 'rgba(239, 68, 68, 0.2)', borderRadius: '0.5rem' }}>
                          <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.25rem' }}>Failed</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: 600, color: '#ef4444' }}>{uploadResult.failed}</div>
                        </div>
                      </div>

                      {uploadResult.failed > 0 && (
                        <div style={{ marginTop: '0.5rem' }}>
                          <div style={{ fontSize: '0.9rem', color: '#e2e8f0', fontWeight: 500, marginBottom: '0.5rem' }}>
                            Failed rows:
                          </div>
                          <div style={{ maxHeight: '200px', overflowY: 'auto', backgroundColor: 'rgba(15, 23, 42, 0.4)', borderRadius: '0.5rem', padding: '0.75rem' }}>
                            {uploadResult.details
                              .filter((d: any) => d.status === 'failed')
                              .map((detail: any, idx: number) => (
                                <div key={idx} style={{ fontSize: '0.85rem', color: '#fca5a5', marginBottom: '0.25rem', padding: '0.25rem 0' }}>
                                  Row {detail.row}: {detail.error}
                                </div>
                              ))}
                          </div>
                        </div>
                      )}

                      {uploadResult.success > 0 && (
                        <div style={{ marginTop: '0.5rem' }}>
                          <div style={{ fontSize: '0.9rem', color: '#e2e8f0', fontWeight: 500, marginBottom: '0.5rem' }}>
                            Successfully imported:
                          </div>
                          <div style={{ maxHeight: '200px', overflowY: 'auto', backgroundColor: 'rgba(15, 23, 42, 0.4)', borderRadius: '0.5rem', padding: '0.75rem' }}>
                            {uploadResult.details
                              .filter((d: any) => d.status === 'success')
                              .slice(0, 10)
                              .map((detail: any, idx: number) => (
                                <div key={idx} style={{ fontSize: '0.85rem', color: '#86efac', marginBottom: '0.25rem', padding: '0.25rem 0' }}>
                                  Row {detail.row}: {detail.name} - {detail.number}
                                </div>
                              ))}
                            {uploadResult.success > 10 && (
                              <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '0.5rem', fontStyle: 'italic' }}>
                                ... and {uploadResult.success - 10} more
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={() => setShowUploadResultModal(false)}
                    >
                      OK
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>
        )}

        {dashboardView === 'signals' && (
          <section className="dashboard-card data-table full" style={{ padding: '0', overflow: 'hidden' }}>
            <div className="table-header" style={{ 
              padding: '2.5rem 2.5rem 2rem',
              borderBottom: '1px solid rgba(148, 163, 184, 0.15)',
              background: 'rgba(30, 41, 59, 0.4)'
            }}>
              <div>
                <h2 style={{ 
                  fontSize: '2rem', 
                  fontWeight: 600, 
                  marginBottom: '0.5rem',
                  color: '#e2e8f0',
                  letterSpacing: '-0.02em'
                }}>
                  Latest Signals
                </h2>
                <p style={{ color: '#94a3b8', fontSize: '1rem', fontWeight: 400 }}>
                  Comprehensive lead information with call summaries and personal insights
                </p>
              </div>
            </div>

            <div style={{ padding: '2rem', maxHeight: 'calc(100vh - 300px)', overflowY: 'auto' }}>
              {loading && (
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'center', 
                  alignItems: 'center', 
                  padding: '6rem',
                  flexDirection: 'column',
                  gap: '1.5rem'
                }}>
                  <div style={{
                    width: '50px',
                    height: '50px',
                    border: '4px solid rgba(217, 119, 6, 0.2)',
                    borderTopColor: '#d97706',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }}></div>
                  <p style={{ color: '#94a3b8', fontSize: '1rem' }}>Loading leads...</p>
                </div>
              )}
              {error && (
                <div style={{
                  padding: '1.5rem',
                  backgroundColor: 'rgba(239, 68, 68, 0.1)',
                  border: '2px solid rgba(239, 68, 68, 0.3)',
                  borderRadius: '1rem',
                  color: '#fca5a5',
                  fontSize: '1rem'
                }}>
                  {error}
                </div>
              )}

              {!loading && !error && (
                <div style={{
                  backgroundColor: 'rgba(30, 41, 59, 0.4)',
                  borderRadius: '1.5rem',
                  border: '1px solid rgba(148, 163, 184, 0.15)',
                  overflow: 'hidden',
                  boxShadow: '0 10px 40px rgba(0, 0, 0, 0.2)',
                  overflowX: 'auto',
                  overflowY: 'auto'
                }}>
                  <div style={{ minWidth: '100%', width: 'max-content' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1200px' }}>
                    <thead>
                      <tr style={{
                        background: 'rgba(30, 41, 59, 0.6)',
                        borderBottom: '1px solid rgba(148, 163, 184, 0.2)'
                      }}>
                        <th style={{
                          padding: '1.25rem 1.5rem',
                          textAlign: 'left',
                          fontSize: '0.875rem',
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                          color: '#cbd5e1',
                          borderRight: '1px solid rgba(148, 163, 184, 0.1)',
                          minWidth: '180px',
                          whiteSpace: 'nowrap'
                        }}>Name</th>
                        <th style={{
                          padding: '1.25rem 1.5rem',
                          textAlign: 'left',
                          fontSize: '0.875rem',
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                          color: '#cbd5e1',
                          borderRight: '1px solid rgba(148, 163, 184, 0.1)',
                          minWidth: '160px',
                          whiteSpace: 'nowrap'
                        }}>Number</th>
                        <th style={{
                          padding: '1.25rem 1.5rem',
                          textAlign: 'left',
                          fontSize: '0.875rem',
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                          color: '#cbd5e1',
                          borderRight: '1px solid rgba(148, 163, 184, 0.1)',
                          minWidth: '250px',
                          whiteSpace: 'nowrap'
                        }}>Call Summary</th>
                        <th style={{
                          padding: '1.25rem 1.5rem',
                          textAlign: 'left',
                          fontSize: '0.875rem',
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                          color: '#cbd5e1',
                          borderRight: '1px solid rgba(148, 163, 184, 0.1)',
                          minWidth: '180px',
                          whiteSpace: 'nowrap'
                        }}>Person Nature</th>
                        <th style={{
                          padding: '1.25rem 1.5rem',
                          textAlign: 'left',
                          fontSize: '0.875rem',
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                          color: '#cbd5e1',
                          minWidth: '250px',
                          whiteSpace: 'nowrap'
                        }}>Personal Info</th>
                      </tr>
                    </thead>

                    <tbody>
                      {leadData.length === 0 ? (
                        <tr>
                          <td colSpan={5} style={{ padding: '4rem', textAlign: 'center', color: '#64748b' }}>
                            No leads found
                          </td>
                        </tr>
                      ) : (
                        leadData.map((lead, index) => (
                          <tr
                            key={lead.name + index}
                            style={{
                              borderBottom: '1px solid rgba(148, 163, 184, 0.08)',
                              transition: 'all 0.2s ease',
                              background: index % 2 === 0 
                                ? 'rgba(30, 41, 59, 0.3)' 
                                : 'rgba(30, 41, 59, 0.2)'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background = 'rgba(30, 41, 59, 0.5)'
                              e.currentTarget.style.boxShadow = 'inset 0 0 0 1px rgba(148, 163, 184, 0.1)'
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = index % 2 === 0 
                                ? 'rgba(30, 41, 59, 0.3)' 
                                : 'rgba(30, 41, 59, 0.2)'
                              e.currentTarget.style.boxShadow = 'none'
                            }}
                          >
                            {/* Name */}
                            <td style={{
                              padding: '1.5rem',
                              borderRight: '1px solid rgba(148, 163, 184, 0.1)',
                              verticalAlign: 'middle'
                            }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                <div style={{
                                  width: '50px',
                                  height: '50px',
                                  borderRadius: '12px',
                                  background: 'linear-gradient(120deg, rgba(217, 119, 6, 0.6) 0%, rgba(245, 158, 11, 0.6) 100%)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '1.1rem',
                                  fontWeight: 600,
                                  color: '#fbbf24',
                                  boxShadow: '0 2px 8px rgba(217, 119, 6, 0.2)',
                                  flexShrink: 0,
                                  border: '1px solid rgba(217, 119, 6, 0.3)'
                                }}>
                                  {lead.name.split(' ').map((s: string) => s[0]).join('').slice(0, 2).toUpperCase()}
                                </div>
                                <div>
                                  <div style={{
                                    fontSize: '1rem',
                                    fontWeight: 700,
                                    color: '#f9fafb',
                                    marginBottom: '0.25rem'
                                  }}>
                                    {lead.name}
                                  </div>
                                  <div style={{
                                    fontSize: '0.75rem',
                                    color: '#94a3b8',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em'
                                  }}>
                                    Lead
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Number */}
                            <td style={{
                              padding: '1.5rem',
                              borderRight: '1px solid rgba(148, 163, 184, 0.1)',
                              verticalAlign: 'middle'
                            }}>
                              <div style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                padding: '0.5rem 0.75rem',
                                backgroundColor: 'rgba(148, 163, 184, 0.1)',
                                borderRadius: '0.5rem',
                                border: '1px solid rgba(148, 163, 184, 0.2)'
                              }}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2">
                                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                                </svg>
                                <span style={{
                                  fontFamily: 'monospace',
                                  fontSize: '0.9rem',
                                  color: '#cbd5e1',
                                  fontWeight: 500
                                }}>
                                  {lead.number}
                                </span>
                              </div>
                            </td>

                            {/* Call Summary */}
                            <td style={{
                              padding: '1.5rem',
                              borderRight: '1px solid rgba(148, 163, 184, 0.1)',
                              verticalAlign: 'top',
                              maxWidth: '300px'
                            }}>
                              {lead.callSummary ? (
                                <div style={{
                                  padding: '0.875rem 1rem',
                                  backgroundColor: 'rgba(148, 163, 184, 0.08)',
                                  border: '1px solid rgba(148, 163, 184, 0.15)',
                                  borderRadius: '0.75rem',
                                  color: '#e2e8f0',
                                  fontSize: '0.9rem',
                                  lineHeight: '1.6',
                                  maxHeight: '120px',
                                  overflowY: 'auto',
                                  wordBreak: 'break-word'
                                }}>
                                  {lead.callSummary}
                                </div>
                              ) : (
                                <span style={{
                                  color: '#64748b',
                                  fontSize: '0.875rem',
                                  fontStyle: 'italic'
                                }}>
                                  No summary available
                                </span>
                              )}
                            </td>

                            {/* Person Nature */}
                            <td style={{
                              padding: '1.5rem',
                              borderRight: '1px solid rgba(148, 163, 184, 0.1)',
                              verticalAlign: 'middle'
                            }}>
                              {lead.personNature ? (
                                <div style={{
                                  display: 'inline-block',
                                  padding: '0.5rem 1rem',
                                  backgroundColor: 'rgba(148, 163, 184, 0.12)',
                                  border: '1px solid rgba(148, 163, 184, 0.2)',
                                  borderRadius: '0.75rem',
                                  color: '#cbd5e1',
                                  fontSize: '0.875rem',
                                  fontWeight: 500,
                                  textTransform: 'capitalize'
                                }}>
                                  {lead.personNature}
                                </div>
                              ) : (
                                <span style={{
                                  color: '#64748b',
                                  fontSize: '0.875rem',
                                  fontStyle: 'italic'
                                }}>
                                  Not specified
                                </span>
                              )}
                            </td>

                            {/* Personal Info */}
                            <td style={{
                              padding: '1.5rem',
                              verticalAlign: 'top',
                              maxWidth: '300px'
                            }}>
                              {lead.personalInfo ? (
                                <div style={{
                                  padding: '0.875rem 1rem',
                                  backgroundColor: 'rgba(148, 163, 184, 0.08)',
                                  border: '1px solid rgba(148, 163, 184, 0.15)',
                                  borderRadius: '0.75rem',
                                  color: '#e2e8f0',
                                  fontSize: '0.9rem',
                                  lineHeight: '1.6',
                                  maxHeight: '120px',
                                  overflowY: 'auto',
                                  wordBreak: 'break-word'
                                }}>
                                  {lead.personalInfo}
                                </div>
                              ) : (
                                <span style={{
                                  color: '#64748b',
                                  fontSize: '0.875rem',
                                  fontStyle: 'italic'
                                }}>
                                  No additional info
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {dashboardView === 'campaigns' && (
          <section className="dashboard-card" style={{ padding: '2.5rem' }}>
            <div className="table-header" style={{ 
              marginBottom: '2rem',
              borderBottom: '1px solid rgba(148, 163, 184, 0.15)',
              paddingBottom: '1.5rem'
            }}>
              <div>
                <h2 style={{ 
                  fontSize: '2rem', 
                  fontWeight: 600, 
                  marginBottom: '0.5rem',
                  color: '#e2e8f0',
                  letterSpacing: '-0.02em'
                }}>
                  Campaigns
                </h2>
                <p style={{ color: '#94a3b8', fontSize: '1rem', fontWeight: 400 }}>
                  View and manage all your campaigns
                </p>
              </div>
            </div>

            {loading && (
              <div style={{ 
                display: 'flex', 
                justifyContent: 'center', 
                alignItems: 'center', 
                padding: '4rem',
                flexDirection: 'column',
                gap: '1.5rem'
              }}>
                <div style={{
                  width: '50px',
                  height: '50px',
                  border: '4px solid rgba(217, 119, 6, 0.2)',
                  borderTopColor: '#d97706',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite'
                }}></div>
                <p style={{ color: '#94a3b8', fontSize: '1rem' }}>Loading campaigns...</p>
              </div>
            )}

            {error && (
              <div style={{
                padding: '1.5rem',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                border: '2px solid rgba(239, 68, 68, 0.3)',
                borderRadius: '1rem',
                color: '#fca5a5',
                fontSize: '1rem',
                marginBottom: '2rem'
              }}>
                {error}
              </div>
            )}

            {!loading && !error && (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
                gap: '1.5rem',
                gridAutoRows: 'min-content',
                alignItems: 'start'
              }}>
                {campaigns.length === 0 ? (
                  <div style={{
                    gridColumn: '1 / -1',
                    padding: '4rem',
                    textAlign: 'center',
                    color: '#64748b'
                  }}>
                    No campaigns found
                  </div>
                ) : (
                  campaigns.map((campaign) => {
                    const isExpanded = expandedCampaignId === campaign.batch_id
                    // Parse dates - handle different formats
                    let startDate: Date | null = null
                    let endDate: Date | null = null
                    
                    if (campaign.start_date) {
                      try {
                        // Try parsing the date string (format: "12/23/2025 9:30pm")
                        const dateStr = campaign.start_date.toString()
                        const dateMatch = dateStr.match(/(\d+)\/(\d+)\/(\d+)\s+(\d+):(\d+)(am|pm)/i)
                        if (dateMatch) {
                          const [, month, day, year, hour, minute, ampm] = dateMatch
                          let h = parseInt(hour, 10)
                          if (ampm.toLowerCase() === 'pm' && h !== 12) h += 12
                          if (ampm.toLowerCase() === 'am' && h === 12) h = 0
                          const isoString = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T${h.toString().padStart(2, '0')}:${minute.padStart(2, '0')}:00`
                          const parsed = new Date(isoString)
                          if (!isNaN(parsed.getTime())) startDate = parsed
                        }
                      } catch (e) {
                        console.warn('Failed to parse start_date:', campaign.start_date, e)
                      }
                    }
                    
                    if (campaign.end_date) {
                      try {
                        const dateStr = campaign.end_date.toString()
                        const dateMatch = dateStr.match(/(\d+)\/(\d+)\/(\d+)\s+(\d+):(\d+)(am|pm)/i)
                        if (dateMatch) {
                          const [, month, day, year, hour, minute, ampm] = dateMatch
                          let h = parseInt(hour, 10)
                          if (ampm.toLowerCase() === 'pm' && h !== 12) h += 12
                          if (ampm.toLowerCase() === 'am' && h === 12) h = 0
                          const isoString = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T${h.toString().padStart(2, '0')}:${minute.padStart(2, '0')}:00`
                          const parsed = new Date(isoString)
                          if (!isNaN(parsed.getTime())) endDate = parsed
                        }
                      } catch (e) {
                        console.warn('Failed to parse end_date:', campaign.end_date, e)
                      }
                    }

                    return (
                      <div
                        key={campaign.batch_id}
                        onClick={() => setExpandedCampaignId(isExpanded ? null : campaign.batch_id)}
                        style={{
                          backgroundColor: 'rgba(30, 41, 59, 0.6)',
                          border: '1px solid rgba(148, 163, 184, 0.2)',
                          borderRadius: '1rem',
                          padding: isExpanded ? '2rem' : '1.5rem',
                          cursor: 'pointer',
                          transition: 'all 0.3s ease',
                          transform: isExpanded ? 'scale(1.02)' : 'scale(1)',
                          boxShadow: isExpanded 
                            ? '0 20px 60px rgba(0, 0, 0, 0.4)' 
                            : '0 4px 12px rgba(0, 0, 0, 0.2)',
                          position: 'relative',
                          zIndex: isExpanded ? 10 : 1,
                          gridRow: isExpanded ? 'span 1' : 'span 1',
                          alignSelf: 'start',
                          overflow: 'visible'
                        }}
                        onMouseEnter={(e) => {
                          if (!isExpanded) {
                            e.currentTarget.style.borderColor = 'rgba(217, 119, 6, 0.4)'
                            e.currentTarget.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.3)'
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isExpanded) {
                            e.currentTarget.style.borderColor = 'rgba(148, 163, 184, 0.2)'
                            e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.2)'
                          }
                        }}
                      >
                        {/* Header */}
                        <div style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          marginBottom: '1rem'
                        }}>
                          <div style={{ flex: 1 }}>
                            <div style={{
                              fontSize: '0.75rem',
                              color: '#94a3b8',
                              textTransform: 'uppercase',
                              letterSpacing: '0.1em',
                              marginBottom: '0.25rem'
                            }}>
                              Batch Number
                            </div>
                            <div style={{
                              fontSize: '1.5rem',
                              fontWeight: 700,
                              color: '#f9fafb',
                              marginBottom: '0.5rem',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.75rem'
                            }}>
                              {campaign.batch_id || 'N/A'}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleEditCampaign(campaign)
                                }}
                                style={{
                                  background: 'rgba(59, 130, 246, 0.2)',
                                  border: '1px solid rgba(59, 130, 246, 0.4)',
                                  borderRadius: '0.375rem',
                                  padding: '0.375rem 0.5rem',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  transition: 'all 0.2s ease'
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.background = 'rgba(59, 130, 246, 0.3)'
                                  e.currentTarget.style.borderColor = 'rgba(59, 130, 246, 0.6)'
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.background = 'rgba(59, 130, 246, 0.2)'
                                  e.currentTarget.style.borderColor = 'rgba(59, 130, 246, 0.4)'
                                }}
                                title="Edit Campaign"
                              >
                                <svg 
                                  width="16" 
                                  height="16" 
                                  viewBox="0 0 24 24" 
                                  fill="none" 
                                  stroke="#60a5fa" 
                                  strokeWidth="2" 
                                  strokeLinecap="round" 
                                  strokeLinejoin="round"
                                >
                                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                                </svg>
                              </button>
                            </div>
                          </div>
                          <div style={{
                            padding: '0.5rem 1rem',
                            backgroundColor: 'rgba(217, 119, 6, 0.2)',
                            borderRadius: '0.5rem',
                            fontSize: '0.875rem',
                            color: '#fbbf24',
                            fontWeight: 600
                          }}>
                            {campaign.phone_numbers?.length || 0} {(campaign.phone_numbers?.length || 0) === 1 ? 'Number' : 'Numbers'}
                          </div>
                        </div>

                        {/* Goal */}
                        <div style={{ marginBottom: '1rem' }}>
                          <div style={{
                            fontSize: '0.75rem',
                            color: '#94a3b8',
                            textTransform: 'uppercase',
                            letterSpacing: '0.1em',
                            marginBottom: '0.5rem'
                          }}>
                            Goal
                          </div>
                          <div style={{
                            fontSize: '1rem',
                            color: '#e2e8f0',
                            lineHeight: '1.5'
                          }}>
                            {campaign.goal || 'No goal specified'}
                          </div>
                        </div>

                        {/* Start Calling Button */}
                        <button
                          type="button"
                          className="primary-btn"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleStartCalling(campaign)
                          }}
                          style={{
                            width: '100%',
                            marginTop: '1rem'
                          }}
                        >
                          Start Calling
                        </button>

                        {/* Expanded Content */}
                        {isExpanded && (
                          <div style={{
                            marginTop: '2rem',
                            paddingTop: '2rem',
                            borderTop: '1px solid rgba(148, 163, 184, 0.2)',
                            animation: 'fadeIn 0.3s ease'
                          }}>
                            {/* Roadmap */}
                            {campaign.roadmap && (
                              <div style={{ marginBottom: '1.5rem' }}>
                                <div style={{
                                  fontSize: '0.875rem',
                                  color: '#94a3b8',
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.1em',
                                  marginBottom: '0.75rem',
                                  fontWeight: 600
                                }}>
                                  Roadmap
                                </div>
                                <div style={{
                                  fontSize: '0.95rem',
                                  color: '#cbd5e1',
                                  lineHeight: '1.6',
                                  whiteSpace: 'pre-wrap',
                                  padding: '1rem',
                                  backgroundColor: 'rgba(15, 23, 42, 0.4)',
                                  borderRadius: '0.5rem',
                                  border: '1px solid rgba(148, 163, 184, 0.1)'
                                }}>
                                  {campaign.roadmap}
                                </div>
                              </div>
                            )}

                            {/* Dates */}
                            <div style={{
                              display: 'grid',
                              gridTemplateColumns: '1fr 1fr',
                              gap: '1rem',
                              marginBottom: '1.5rem'
                            }}>
                              {campaign.start_date && (
                                <div>
                                  <div style={{
                                    fontSize: '0.75rem',
                                    color: '#94a3b8',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.1em',
                                    marginBottom: '0.5rem'
                                  }}>
                                    Start Date
                                  </div>
                                  <div style={{
                                    fontSize: '0.95rem',
                                    color: '#e2e8f0',
                                    fontWeight: 500
                                  }}>
                                    {startDate 
                                      ? startDate.toLocaleString('en-US', {
                                          year: 'numeric',
                                          month: 'short',
                                          day: 'numeric',
                                          hour: '2-digit',
                                          minute: '2-digit'
                                        })
                                      : campaign.start_date
                                    }
                                  </div>
                                </div>
                              )}
                              {campaign.end_date && (
                                <div>
                                  <div style={{
                                    fontSize: '0.75rem',
                                    color: '#94a3b8',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.1em',
                                    marginBottom: '0.5rem'
                                  }}>
                                    End Date
                                  </div>
                                  <div style={{
                                    fontSize: '0.95rem',
                                    color: '#e2e8f0',
                                    fontWeight: 500
                                  }}>
                                    {endDate 
                                      ? endDate.toLocaleString('en-US', {
                                          year: 'numeric',
                                          month: 'short',
                                          day: 'numeric',
                                          hour: '2-digit',
                                          minute: '2-digit'
                                        })
                                      : campaign.end_date
                                    }
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Phone Numbers */}
                            <div>
                              <div style={{
                                fontSize: '0.875rem',
                                color: '#94a3b8',
                                textTransform: 'uppercase',
                                letterSpacing: '0.1em',
                                marginBottom: '0.75rem',
                                fontWeight: 600
                              }}>
                                Phone Numbers ({campaign.phone_numbers && Array.isArray(campaign.phone_numbers) ? campaign.phone_numbers.length : 0})
                              </div>
                              {campaign.phone_numbers && Array.isArray(campaign.phone_numbers) && campaign.phone_numbers.length > 0 ? (
                                <div style={{
                                  maxHeight: '200px',
                                  overflowY: 'auto',
                                  padding: '1rem',
                                  backgroundColor: 'rgba(15, 23, 42, 0.4)',
                                  borderRadius: '0.5rem',
                                  border: '1px solid rgba(148, 163, 184, 0.1)',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '0.5rem'
                                }}>
                                  {campaign.phone_numbers.map((phone: string, idx: number) => (
                                    <div
                                      key={idx}
                                      style={{
                                        padding: '0.5rem 0.75rem',
                                        backgroundColor: 'rgba(30, 41, 59, 0.6)',
                                        borderRadius: '0.375rem',
                                        fontFamily: 'monospace',
                                        fontSize: '0.9rem',
                                        color: '#cbd5e1'
                                      }}
                                    >
                                      {phone}
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div style={{
                                  padding: '1rem',
                                  backgroundColor: 'rgba(15, 23, 42, 0.4)',
                                  borderRadius: '0.5rem',
                                  border: '1px solid rgba(148, 163, 184, 0.1)',
                                  color: '#94a3b8',
                                  fontSize: '0.9rem',
                                  fontStyle: 'italic',
                                  textAlign: 'center'
                                }}>
                                  No phone numbers available
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            )}

            {/* Edit Campaign Modal */}
            {showEditCampaignModal && editingCampaign && (
              <div className="modal-overlay" onClick={() => {
                setShowEditCampaignModal(false)
                setError('')
              }}>
                <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '700px', maxHeight: '90vh', overflowY: 'auto' }}>
                  <div className="modal-header">
                    <h2>Edit Campaign</h2>
                    <button 
                      className="modal-close"
                      onClick={() => {
                        setShowEditCampaignModal(false)
                        setError('')
                        setEditingCampaign(null)
                        setEditCampaignGoal('')
                        setEditCampaignRoadmap('')
                        setEditCampaignStartDate('')
                        setEditSelectedPhoneNumbers([])
                      }}
                    >
                      ×
                    </button>
                  </div>
                  <div className="modal-body">
                    {error && (
                      <div style={{
                        padding: '0.75rem 1rem',
                        backgroundColor: 'rgba(239, 68, 68, 0.2)',
                        border: '1px solid rgba(239, 68, 68, 0.4)',
                        borderRadius: '0.5rem',
                        color: '#fca5a5',
                        fontSize: '0.9rem',
                        marginBottom: '1rem'
                      }}>
                        {error}
                      </div>
                    )}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <label style={{ fontSize: '0.9rem', color: '#e2e8f0', fontWeight: 500 }}>
                          Goal of the campaign
                        </label>
                        <input
                          type="text"
                          value={editCampaignGoal}
                          onChange={(e) => setEditCampaignGoal(e.target.value)}
                          placeholder="Example: Book 20 qualified meetings for the sales team"
                          style={{
                            padding: '0.5rem 0.75rem',
                            borderRadius: '0.5rem',
                            border: '1px solid rgba(148, 163, 184, 0.5)',
                            backgroundColor: 'rgba(15, 23, 42, 0.8)',
                            color: '#f9fafb',
                            fontSize: '0.9rem',
                            outline: 'none',
                          }}
                        />
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <label style={{ fontSize: '0.9rem', color: '#e2e8f0', fontWeight: 500 }}>
                          The roadmap of the campaign
                        </label>
                        <textarea
                          value={editCampaignRoadmap}
                          onChange={(e) => setEditCampaignRoadmap(e.target.value)}
                          placeholder="Example: 1) Warm-up intro, 2) Qualify lead, 3) Present main offer, 4) Handle objections, 5) Schedule follow-up call..."
                          rows={4}
                          style={{
                            padding: '0.5rem 0.75rem',
                            borderRadius: '0.5rem',
                            border: '1px solid rgba(148, 163, 184, 0.5)',
                            backgroundColor: 'rgba(15, 23, 42, 0.8)',
                            color: '#f9fafb',
                            fontSize: '0.9rem',
                            outline: 'none',
                            resize: 'vertical',
                            fontFamily: 'inherit'
                          }}
                        />
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <label style={{ fontSize: '0.9rem', color: '#e2e8f0', fontWeight: 500 }}>
                          Start Date
                        </label>
                        <input
                          type="datetime-local"
                          value={editCampaignStartDate}
                          step="3600"
                          onChange={(e) => {
                            const value = e.target.value
                            if (value) {
                              // Set minutes to 00
                              const dateTime = new Date(value)
                              dateTime.setMinutes(0)
                              dateTime.setSeconds(0)
                              const year = dateTime.getFullYear()
                              const month = String(dateTime.getMonth() + 1).padStart(2, '0')
                              const day = String(dateTime.getDate()).padStart(2, '0')
                              const hours = String(dateTime.getHours()).padStart(2, '0')
                              setEditCampaignStartDate(`${year}-${month}-${day}T${hours}:00`)
                            } else {
                              setEditCampaignStartDate('')
                            }
                          }}
                          style={{
                            padding: '0.5rem 0.75rem',
                            borderRadius: '0.5rem',
                            border: '1px solid rgba(148, 163, 184, 0.5)',
                            backgroundColor: 'rgba(15, 23, 42, 0.8)',
                            color: '#f9fafb',
                            fontSize: '0.9rem',
                            outline: 'none',
                          }}
                        />
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <label style={{ fontSize: '0.9rem', color: '#e2e8f0', fontWeight: 500 }}>
                          Phone Numbers ({editSelectedPhoneNumbers.length} selected)
                        </label>
                        <div style={{
                          maxHeight: '250px',
                          overflowY: 'auto',
                          padding: '0.75rem',
                          backgroundColor: 'rgba(15, 23, 42, 0.4)',
                          borderRadius: '0.5rem',
                          border: '1px solid rgba(148, 163, 184, 0.2)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.5rem'
                        }}>
                          {allClients.length === 0 ? (
                            <div style={{ 
                              padding: '1rem', 
                              textAlign: 'center', 
                              color: '#94a3b8',
                              fontSize: '0.9rem',
                              fontStyle: 'italic'
                            }}>
                              Loading clients...
                            </div>
                          ) : (
                            allClients.map((client) => {
                              const isSelected = editSelectedPhoneNumbers.includes(client.number)
                              return (
                                <label
                                  key={client.id}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.75rem',
                                    padding: '0.5rem',
                                    borderRadius: '0.375rem',
                                    cursor: 'pointer',
                                    backgroundColor: isSelected ? 'rgba(59, 130, 246, 0.2)' : 'transparent',
                                    border: isSelected ? '1px solid rgba(59, 130, 246, 0.4)' : '1px solid transparent',
                                    transition: 'all 0.2s ease'
                                  }}
                                  onMouseEnter={(e) => {
                                    if (!isSelected) {
                                      e.currentTarget.style.backgroundColor = 'rgba(148, 163, 184, 0.1)'
                                    }
                                  }}
                                  onMouseLeave={(e) => {
                                    if (!isSelected) {
                                      e.currentTarget.style.backgroundColor = 'transparent'
                                    }
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setEditSelectedPhoneNumbers([...editSelectedPhoneNumbers, client.number])
                                      } else {
                                        setEditSelectedPhoneNumbers(editSelectedPhoneNumbers.filter(p => p !== client.number))
                                      }
                                    }}
                                    style={{
                                      width: '18px',
                                      height: '18px',
                                      cursor: 'pointer',
                                      accentColor: '#3b82f6'
                                    }}
                                  />
                                  <div style={{ flex: 1 }}>
                                    <div style={{ 
                                      fontSize: '0.9rem', 
                                      color: '#e2e8f0', 
                                      fontWeight: 500 
                                    }}>
                                      {client.name || 'Unnamed'}
                                    </div>
                                    <div style={{ 
                                      fontSize: '0.85rem', 
                                      color: '#94a3b8',
                                      fontFamily: 'monospace'
                                    }}>
                                      {client.number}
                                    </div>
                                  </div>
                                </label>
                              )
                            })
                          )}
                        </div>
                        <div style={{ 
                          fontSize: '0.8rem', 
                          color: '#64748b',
                          marginTop: '-0.25rem'
                        }}>
                          Select the phone numbers to include in this campaign
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="modal-footer" style={{ display: 'flex', gap: '0.75rem' }}>
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => {
                        setShowEditCampaignModal(false)
                        setError('')
                        setEditingCampaign(null)
                        setEditCampaignGoal('')
                        setEditCampaignRoadmap('')
                        setEditCampaignStartDate('')
                        setEditSelectedPhoneNumbers([])
                      }}
                      style={{ flex: 1 }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={updateCampaign}
                      disabled={loading}
                      style={{ flex: 1 }}
                    >
                      {loading ? 'Updating...' : 'Update Campaign'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    )
  }

  // LOGIN + REGISTER PAGE
  return (
    <div className={`app-root ${showAuth ? 'auth-visible' : 'landing-only'}`}>
      <div className={`brand-side ${showAuth ? 'brand-split' : 'brand-full'}`}>
        <div className="brand-overlay" />
        <div className="brand-content">
          <div className="brand-logo-row">
            <img src="/mood-events-logo.png" alt="Mood Events logo" className="brand-logo" />
            <span className="brand-name">Mood Events</span>
          </div>
          <h1 className="brand-headline">
            Welcome to <span className="brand-glow-word">Mood Events</span> Call Center
          </h1>
          <p className="brand-subtitle">Advanced Call Center Management System</p>
          <p className="brand-caption">
            We provide integrated solutions for managing calls and marketing campaigns with high efficiency
          </p>
          
          {/* Services Section - Horizontal Layout */}
          <div style={{
            marginTop: '2rem',
            padding: '0'
          }}>
            <h3 style={{
              margin: '0 0 1rem 0',
              fontSize: '1.3rem',
              fontWeight: 700,
              color: '#ffffff',
              letterSpacing: '0.02em'
            }}>
              What We Offer
            </h3>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '1rem',
              marginTop: '1rem'
            }}>
              {/* Service Card 1 */}
              <div style={{
                padding: '1.25rem',
                borderRadius: '0.875rem',
                background: 'rgba(236, 72, 153, 0.15)',
                border: '1px solid rgba(236, 72, 153, 0.3)',
                backdropFilter: 'blur(12px)',
                transition: 'all 0.3s ease',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)'
                e.currentTarget.style.boxShadow = '0 12px 30px rgba(236, 72, 153, 0.3)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = 'none'
              }}
              >
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: 'rgba(236, 72, 153, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '0.75rem',
                  border: '1px solid rgba(236, 72, 153, 0.4)'
                }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ec4899" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                  </svg>
                </div>
                <h4 style={{
                  margin: '0 0 0.4rem 0',
                  fontSize: '0.95rem',
                  fontWeight: 600,
                  color: '#ffffff'
                }}>
                  Smart Call Management
                </h4>
                <p style={{
                  margin: 0,
                  color: '#d1d5db',
                  fontSize: '0.8rem',
                  lineHeight: '1.4'
                }}>
                  Advanced system for managing incoming and outgoing calls with comprehensive tracking
                </p>
              </div>

              {/* Service Card 2 */}
              <div style={{
                padding: '1.25rem',
                borderRadius: '0.875rem',
                background: 'rgba(168, 85, 247, 0.15)',
                border: '1px solid rgba(168, 85, 247, 0.3)',
                backdropFilter: 'blur(12px)',
                transition: 'all 0.3s ease',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)'
                e.currentTarget.style.boxShadow = '0 12px 30px rgba(168, 85, 247, 0.3)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = 'none'
              }}
              >
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: 'rgba(168, 85, 247, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '0.75rem',
                  border: '1px solid rgba(168, 85, 247, 0.4)'
                }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#a855f7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                    <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                    <path d="M2 8c0-2.2.9-4.2 2.34-5.66"></path>
                    <path d="M22 8c0-2.2-.9-4.2-2.34-5.66"></path>
                  </svg>
                </div>
                <h4 style={{
                  margin: '0 0 0.4rem 0',
                  fontSize: '0.95rem',
                  fontWeight: 600,
                  color: '#ffffff'
                }}>
                  Campaign Management
                </h4>
                <p style={{
                  margin: 0,
                  color: '#d1d5db',
                  fontSize: '0.8rem',
                  lineHeight: '1.4'
                }}>
                  Create and manage marketing campaigns with performance and results tracking
                </p>
              </div>

              {/* Service Card 3 */}
              <div style={{
                padding: '1.25rem',
                borderRadius: '0.875rem',
                background: 'rgba(219, 39, 119, 0.15)',
                border: '1px solid rgba(219, 39, 119, 0.3)',
                backdropFilter: 'blur(12px)',
                transition: 'all 0.3s ease',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)'
                e.currentTarget.style.boxShadow = '0 12px 30px rgba(219, 39, 119, 0.3)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = 'none'
              }}
              >
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: 'rgba(219, 39, 119, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '0.75rem',
                  border: '1px solid rgba(219, 39, 119, 0.4)'
                }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#db2777" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="20" x2="18" y2="10"></line>
                    <line x1="12" y1="20" x2="12" y2="4"></line>
                    <line x1="6" y1="20" x2="6" y2="14"></line>
                  </svg>
                </div>
                <h4 style={{
                  margin: '0 0 0.4rem 0',
                  fontSize: '0.95rem',
                  fontWeight: 600,
                  color: '#ffffff'
                }}>
                  Analytics & Reports
                </h4>
                <p style={{
                  margin: 0,
                  color: '#d1d5db',
                  fontSize: '0.8rem',
                  lineHeight: '1.4'
                }}>
                  Detailed reports and comprehensive statistics on call and campaign performance
                </p>
              </div>

              {/* Service Card 4 */}
              <div style={{
                padding: '1.25rem',
                borderRadius: '0.875rem',
                background: 'rgba(147, 51, 234, 0.15)',
                border: '1px solid rgba(147, 51, 234, 0.3)',
                backdropFilter: 'blur(12px)',
                transition: 'all 0.3s ease',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)'
                e.currentTarget.style.boxShadow = '0 12px 30px rgba(147, 51, 234, 0.3)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = 'none'
              }}
              >
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: 'rgba(147, 51, 234, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '0.75rem',
                  border: '1px solid rgba(147, 51, 234, 0.4)'
                }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9333ea" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                    <line x1="8" y1="21" x2="16" y2="21"></line>
                    <line x1="12" y1="17" x2="12" y2="21"></line>
                  </svg>
                </div>
                <h4 style={{
                  margin: '0 0 0.4rem 0',
                  fontSize: '0.95rem',
                  fontWeight: 600,
                  color: '#ffffff'
                }}>
                  AI-Powered Intelligence
                </h4>
                <p style={{
                  margin: 0,
                  color: '#d1d5db',
                  fontSize: '0.8rem',
                  lineHeight: '1.4'
                }}>
                  Automatic call analysis and customer classification by intent
                </p>
              </div>
            </div>
          </div>

          {/* Get Started Button - Only show when auth is not visible */}
          {!showAuth && (
            <div style={{
              marginTop: '2rem',
              marginBottom: '0',
              display: 'flex',
              justifyContent: 'center'
            }}>
              <button
                onClick={() => setShowAuth(true)}
                style={{
                  padding: '1rem 2.5rem',
                  fontSize: '1rem',
                  fontWeight: 600,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  background: '#ec4899',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '999px',
                  cursor: 'pointer',
                  boxShadow: '0 8px 24px rgba(236, 72, 153, 0.4)',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#db2777'
                  e.currentTarget.style.transform = 'translateY(-2px)'
                  e.currentTarget.style.boxShadow = '0 12px 32px rgba(236, 72, 153, 0.5)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#ec4899'
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = '0 8px 24px rgba(236, 72, 153, 0.4)'
                }}
              >
                Get Started
              </button>
            </div>
          )}
        </div>
      </div>

      <div className={`auth-side ${showAuth ? 'auth-visible' : 'auth-hidden'}`}>
        <div className="auth-shell">
          <div className="auth-toggle">
            <button
              className={`toggle-btn ${isLogin ? 'active' : ''}`}
              onClick={() => {
                setView('login')
                setError('')
              }}
            >
              Login
            </button>
            <button
              className={`toggle-btn ${!isLogin ? 'active' : ''}`}
              onClick={() => {
                setView('register')
                setError('')
              }}
            >
              Register
            </button>

            <div className={`toggle-indicator ${isLogin ? 'left' : 'right'}`} />
          </div>

          <div className="auth-forms">
            {/* LOGIN PANEL */}
            <div className={`auth-form-panel ${isLogin ? 'panel-active' : 'panel-inactive-left'}`}>
              <h2 className="auth-title">Sign in to Mood Events</h2>

              <form
                className="auth-form"
                onSubmit={e => {
                  e.preventDefault()
                  handleLogin()
                }}
              >
                <div className="field">
                  <label>Email</label>
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label>Password</label>
                  <input
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                  />
                </div>

                <button type="submit" className="primary-btn">
                  Continue
                </button>
              </form>
            </div>

            {/* REGISTER PANEL */}
            <div className={`auth-form-panel ${!isLogin ? 'panel-active' : 'panel-inactive-right'}`}>
              <h2 className="auth-title">Create your account</h2>

              <form
                className="auth-form"
                onSubmit={e => {
                  e.preventDefault()
                  handleRegister()
                }}
              >
                {error && <p className="error-text">{error}</p>}
                <div className="field">
                  <label>Full name</label>
                  <input
                    type="text"
                    placeholder="John Doe"
                    value={name}
                    onChange={e => setName(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label>Email</label>
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                  />
                </div>

                <div className="field-row">
                  <div className="field">
                    <label>Password</label>
                    <input
                      type="password"
                      placeholder="Create a password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                    />
                  </div>

                  <div className="field">
                    <label>Confirm password</label>
                    <input
                      type="password"
                      placeholder="Repeat your password"
                      value={confirm}
                      onChange={e => setConfirm(e.target.value)}
                    />
                  </div>
                </div>

                <button type="submit" className="primary-btn">
                  Create account
                </button>
              </form>
            </div>
          </div>

          {/* Login Error Modal */}
          {showLoginErrorModal && (
            <div className="modal-overlay" onClick={() => setShowLoginErrorModal(false)}>
              <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                  <h2>Login Error</h2>
                  <button 
                    className="modal-close"
                    onClick={() => setShowLoginErrorModal(false)}
                  >
                    ×
                  </button>
                </div>
                <div className="modal-body">
                  <p style={{ margin: 0, fontSize: '1rem', color: '#f9fafb' }}>
                    Email or password is incorrect.
                    <br />
                    Please try again.
                  </p>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={() => setShowLoginErrorModal(false)}
                  >
                    OK
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Register Success Modal */}
          {showRegisterSuccessModal && (
            <div className="modal-overlay" onClick={() => {
              setShowRegisterSuccessModal(false)
              setView('dashboard')
            }}>
              <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                  <h2>Registration Successful</h2>
                  <button 
                    className="modal-close"
                    onClick={() => {
                      setShowRegisterSuccessModal(false)
                      setView('dashboard')
                    }}
                  >
                    ×
                  </button>
                </div>
                <div className="modal-body">
                  <p style={{ margin: 0, fontSize: '1rem', color: '#f9fafb' }}>
                    Your account has been created successfully!
                    <br />
                    You will be redirected to the dashboard.
                  </p>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={() => {
                      setShowRegisterSuccessModal(false)
                      setView('dashboard')
                    }}
                  >
                    OK
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default App

