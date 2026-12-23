import { TableToolbar, TableSearchField, TableFilterButton } from "../../components/table/TableToolbar";
import OperationalRecordCard, { RecordCardField } from "../../components/table/OperationalRecordCard"
import FilterDropdownPortal from "../../components/table/FilterDropdownPortal"
import { useEffect, useMemo, useRef, useState } from "react"
import { CalendarClock, MapPin, PackageCheck, RefreshCw, Download, Warehouse  } from "lucide-react"
import Alert from "../../components/Alert"
import ModalCloseButton from "../../components/ui/ModalCloseButton"
import { api, getApiError } from "../../lib/api"
import { downloadFilteredCsv } from "../../lib/filteredCsv"
import Pagination from "../../components/table/Pagination"
import TableActionButton from "../../components/table/TableActionButton"
import TableLoadingRow from "../../components/table/TableLoadingRow"
import TableCrudActions from "../../components/table/TableCrudActions"
import { useAuthStore } from "../../stores/authStore"
import { hasModulePermission } from "../../lib/permissions"

const bookingStatusesForInventory = [
  "gate_in_approved",
  "stored_in_assigned_area",
  "gate_out_requested",
  "gate_out_approved",
]

const statusLabel = {
  approved_area_assigned: "Approved / Receiving Yard",
  gate_in_approved: "Gate-In Approved",
  stored_in_assigned_area: "Stored in Assigned Area",
  gate_out_requested: "Gate-Out Requested",
  gate_out_approved: "Gate-Out Approved",
  gate_out_reversal_requested: "Gate-Out Reversal Requested",
  completed_gate_out_done: "Completed / Gate-Out Done",
}

const billingLabel = {
  unpaid: "Unpaid",
  payment_submitted: "Payment Submitted",
  payment_under_review: "Payment Under Review",
  payment_rejected: "Payment Rejected",
  additional_payment_required: "Additional Payment Required",
  paid_approved: "Paid / Approved",
}

const statusClass = (status) => {
  if (status === "gate_in_approved") return "bg-amber-50 text-amber-700"
  if (status === "stored_in_assigned_area") return "bg-blue-50 text-blue-700"
  if (["gate_out_requested", "gate_out_approved", "gate_out_reversal_requested"].includes(status)) return "bg-blue-50 text-blue-700"
  return "bg-slate-100 text-slate-700"
}

const billingClass = (status) => {
  if (status === "paid_approved") return "bg-blue-50 text-blue-700"
  if (status === "payment_under_review" || status === "payment_submitted") return "bg-amber-50 text-amber-700"
  if (status === "payment_rejected") return "bg-red-50 text-red-700"
  return "bg-slate-100 text-slate-700"
}

const formatDate = (value) => {
  if (!value) return "-"
  return new Date(value).toLocaleString()
}

const getInventoryEnteredTime = (container) => {
  const value = container.inventoryEnteredAt
    || container.gateInApprovedAt
    || container.storedAt
    || container.storageStartDate
    || container.createdAt
  const time = value ? new Date(value).getTime() : 0
  return Number.isFinite(time) ? time : 0
}

const Field = ({ label, children, hint }) => (
  <label className="block">
    <span className="mb-1.5 block text-xs font-black uppercase tracking-wide text-slate-500">{label}</span>
    {children}
    {hint && <span className="mt-1 block text-xs font-semibold text-slate-400">{hint}</span>}
  </label>
)

const StatCard = ({ label, value, icon: Icon }) => (
  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
    <div className="flex items-center justify-between gap-4">
      <div>
        <div className="text-xs font-black uppercase tracking-wide text-slate-500">{label}</div>
        <div className="mt-2 text-3xl font-black text-slate-950">{value}</div>
      </div>
      <div className="grid h-11 w-11 place-items-center rounded-2xl bg-white text-emerald-700 shadow-sm">
        <Icon size={20} />
      </div>
    </div>
  </div>
)

const LocationModal = ({ open, container, areas, blocks, slots, loadingBlocks, saving, onClose, onAreaChange, onBlockChange, onSubmit, form, setForm }) => {
  const selectedBlock = blocks.find((block) => block.id === form.blockId)
  const currentSlotKey = container ? `${container.bay}-${container.row}-${container.tier}` : ""

  if (!open || !container) return null

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  return (
    <div className="fixed inset-0 z-[9998] grid place-items-center bg-slate-950/[0.55] p-4 backdrop-blur-sm">
      <div className="w-full max-w-3xl overflow-hidden rounded-[1.5rem] bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-black uppercase tracking-wide text-emerald-700">
              <MapPin size={14} /> Relocate Container
            </div>
            <h2 className="mt-3 text-2xl font-black text-slate-950">{container.containerNumber}</h2>
            <p className="mt-1 text-sm font-semibold text-slate-500">
              Current location: {container.areaName || "No area"} / {container.blockCode || container.blockName || "No block"} / {container.slotNumber || "No slot"}
            </p>
          </div>
          <ModalCloseButton onClick={onClose} label="Close location form" />
        </div>

        <form onSubmit={onSubmit} className="space-y-5 p-5">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Yard Area">
              <select className="input" name="areaId" value={form.areaId} onChange={(event) => onAreaChange(event.target.value)} required>
                <option value="">Select area</option>
                {areas.map((area) => (
                  <option key={area.id} value={area.id}>{area.name} • {area.availableSlots ?? 0} TEU available</option>
                ))}
              </select>
            </Field>

            <Field label="Block">
              <select className="input" name="blockId" value={form.blockId} onChange={(event) => onBlockChange(event.target.value)} required disabled={!form.areaId || loadingBlocks}>
                <option value="">{loadingBlocks ? "Loading blocks..." : "Select block"}</option>
                {blocks.map((block) => (
                  <option key={block.id} value={block.id}>{block.code} - {block.name} • {block.containerSize}ft • {block.availableSlots ?? 0} TEU left</option>
                ))}
              </select>
            </Field>
          </div>

          {selectedBlock && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm font-bold text-slate-600">
              Block limit: Bay {selectedBlock.bayCount || selectedBlock.lineCount || 1}, Row {selectedBlock.rowCount || 1}, Tier {selectedBlock.tierCount || 1}. The backend will reject occupied or reserved slots.
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Bay">
              <input className="input" name="bay" type="number" min="1" max={selectedBlock?.bayCount || selectedBlock?.lineCount || undefined} value={form.bay} onChange={handleChange} required />
            </Field>
            <Field label="Row">
              <input className="input" name="row" type="number" min="1" max={selectedBlock?.rowCount || undefined} value={form.row} onChange={handleChange} required />
            </Field>
            <Field label="Tier">
              <input className="input" name="tier" type="number" min="1" max={selectedBlock?.tierCount || undefined} value={form.tier} onChange={handleChange} required />
            </Field>
          </div>

          {slots.length > 0 && (
            <div className="rounded-2xl border border-slate-200 p-4">
              <div className="text-xs font-black uppercase tracking-wide text-slate-500">Unavailable slots in selected block</div>
              <div className="mt-3 flex max-h-32 flex-wrap gap-2 overflow-y-auto">
                {slots.slice(0, 80).map((slot) => {
                  const isCurrent = slot.key === currentSlotKey
                  return (
                    <span key={`${slot.key}-${slot.reference}`} className={`rounded-full px-3 py-1 text-xs font-black ${isCurrent ? "bg-emerald-50 text-emerald-700" : slot.type === "occupied" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>
                      B{slot.bay} R{slot.row} T{slot.tier}{isCurrent ? " • current" : ""}
                    </span>
                  )
                })}
                {slots.length > 80 && <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-500">+{slots.length - 80} more</span>}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving..." : "Save New Location"}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

const AdminInventory = () => {
  const [areas, setAreas] = useState([])
  const [containers, setContainers] = useState([])
  const [summary, setSummary] = useState(null)
  const [inventoryStats, setInventoryStats] = useState({ totalContainers: 0, waitingStorage: 0, inventoryTeu: 0, inventoryFeu: 0 })
  const [inventoryTruncated, setInventoryTruncated] = useState(false)
  const [selectedAreaId, setSelectedAreaId] = useState("")
  const [selectedStatus, setSelectedStatus] = useState("all")
  const [search, setSearch] = useState("")
  const [showFilters, setShowFilters] = useState(false)
  const filterRef = useRef(null)
  const [loading, setLoading] = useState(true)
  const [tableLoading, setTableLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [paginationMeta, setPaginationMeta] = useState({ total: 0, totalPages: 1 })
  const [alert, setAlert] = useState({ type: "", message: "" })

  const [modalOpen, setModalOpen] = useState(false)
  const [selectedContainer, setSelectedContainer] = useState(null)
  const [editingContainer, setEditingContainer] = useState(null)
  const [deletingId, setDeletingId] = useState("")
  const [locationForm, setLocationForm] = useState({ areaId: "", blockId: "", bay: 1, row: 1, tier: 1 })
  const [modalBlocks, setModalBlocks] = useState([])
  const [modalSlots, setModalSlots] = useState([])
  const [loadingBlocks, setLoadingBlocks] = useState(false)
  const [savingLocation, setSavingLocation] = useState(false)
  const inventoryRequestRef = useRef(0)
  const inventoryAbortRef = useRef(null)
  const inventoryInFlightRef = useRef({ key: "", promise: null })
  const initialLoadStartedRef = useRef(false)
  const realtimeRefreshTimerRef = useRef(null)
  const realtimeRefreshFlagsRef = useRef({ inventory: false, yard: false })
  const user = useAuthStore((state) => state.user)
  const canDeleteBooking = hasModulePermission(user, "operations", "delete")

  const bookingContainers = useMemo(() => {
    return containers
      .filter((container) => container.source === "booking" && bookingStatusesForInventory.includes(container.bookingStatus))
      .sort((a, b) => getInventoryEnteredTime(b) - getInventoryEnteredTime(a))
  }, [containers])


  const filteredContainers = bookingContainers


  const inventoryFilterKey = `${selectedAreaId}|${selectedStatus}|${search.trim()}`
  const inventoryFilterRef = useRef(null)
  inventoryFilterRef.current = { selectedAreaId, selectedStatus, search: search.trim() }
  const lastRequestedFilterKeyRef = useRef(inventoryFilterKey)

  const containerPagination = {
    page,
    setPage,
    pageSize,
    setPageSize: (value) => { setPageSize(Number(value) || 10); setPage(1) },
    totalItems: paginationMeta.total,
    totalPages: paginationMeta.totalPages,
    startItem: paginationMeta.total === 0 ? 0 : (page - 1) * pageSize + 1,
    endItem: Math.min(page * pageSize, paginationMeta.total),
    pageSizeOptions: [10, 25, 50, 100],
    paginatedItems: filteredContainers,
  }

  const loadAreas = async () => {
    const { data } = await api.get("/admin/inventory/areas")
    setAreas(data.areas || [])
  }

  const loadSummary = async () => {
    const { data } = await api.get("/admin/inventory/summary")
    setSummary(data.summary || null)
  }

  const loadContainers = async ({ includeStats = false, includeMeta = false } = {}) => {
    const filters = inventoryFilterRef.current || {}
    const params = new URLSearchParams({
      source: "booking",
      page: String(page),
      limit: String(pageSize),
      includeStats: includeStats ? "true" : "false",
      includeMeta: includeMeta ? "true" : "false",
    })
    if (filters.selectedAreaId) params.set("areaId", filters.selectedAreaId)
    if (filters.selectedStatus && filters.selectedStatus !== "all") params.set("status", filters.selectedStatus)
    if (filters.search) params.set("search", filters.search)

    const requestKey = params.toString()
    const currentInFlight = inventoryInFlightRef.current
    if (currentInFlight.promise && currentInFlight.key === requestKey) return currentInFlight.promise

    if (inventoryAbortRef.current) inventoryAbortRef.current.abort()
    const controller = new AbortController()
    inventoryAbortRef.current = controller
    const requestId = ++inventoryRequestRef.current

    setTableLoading(true)
    let requestPromise
    requestPromise = api.get(`/admin/inventory/module-data?${requestKey}`, { signal: controller.signal })
      .then(({ data }) => {
        if (requestId !== inventoryRequestRef.current) return
        setContainers(data.containers || [])
        setPaginationMeta({ total: Number(data.pagination?.total) || 0, totalPages: Math.max(Number(data.pagination?.totalPages) || 1, 1) })
        if (includeMeta) {
          setAreas(data.areas || [])
          setSummary(data.summary || null)
        }
        if (data.stats) {
          setInventoryStats({
            totalContainers: Number(data.stats.totalContainers) || 0,
            waitingStorage: Number(data.stats.waitingStorage) || 0,
            inventoryTeu: Number(data.stats.inventoryTeu) || 0,
            inventoryFeu: Number(data.stats.inventoryFeu) || 0,
          })
        }
        setInventoryTruncated(Boolean(data.truncated))
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED" || error?.name === "CanceledError" || controller.signal.aborted) return
        throw error
      })
      .finally(() => {
        if (inventoryInFlightRef.current.promise === requestPromise) inventoryInFlightRef.current = { key: "", promise: null }
        if (inventoryAbortRef.current === controller) inventoryAbortRef.current = null
        if (requestId === inventoryRequestRef.current) setTableLoading(false)
      })

    inventoryInFlightRef.current = { key: requestKey, promise: requestPromise }
    return requestPromise
  }

  const exportAllFiltered = async () => {
    if (exporting) return
    setExporting(true)
    setAlert({ type: "", message: "" })
    try {
      const params = { source: "booking" }
      if (selectedAreaId) params.areaId = selectedAreaId
      if (selectedStatus !== "all") params.status = selectedStatus
      if (search.trim()) params.search = search.trim()
      await downloadFilteredCsv("/admin/inventory/export", params, "inventory-filtered")
    } catch (error) {
      setAlert({ type: "error", message: getApiError(error) })
    } finally {
      setExporting(false)
    }
  }

  const loadAll = async () => {
    try {
      setLoading(true)
      setAlert({ type: "", message: "" })
      await loadContainers({ includeStats: true, includeMeta: true })
    } catch (error) {
      if (error?.code !== "ERR_CANCELED" && error?.name !== "CanceledError") {
        setAlert({ type: "error", message: getApiError(error) })
      }
    } finally {
      setLoading(false)
    }
  }

  const refreshInventory = async ({ refreshYard = false } = {}) => {
    if (realtimeRefreshTimerRef.current) {
      window.clearTimeout(realtimeRefreshTimerRef.current)
      realtimeRefreshTimerRef.current = null
      realtimeRefreshFlagsRef.current = { inventory: false, yard: false }
    }
    const jobs = [loadContainers({ includeStats: true })]
    if (refreshYard) jobs.push(loadAreas(), loadSummary())
    return Promise.all(jobs)
  }

  useEffect(() => {
    if (initialLoadStartedRef.current) return
    initialLoadStartedRef.current = true
    loadAll()
  }, [])

  useEffect(() => { setPage(1) }, [inventoryFilterKey])

  useEffect(() => {
    if (!initialLoadStartedRef.current) return undefined
    const requestKey = `${inventoryFilterKey}|${page}|${pageSize}`
    if (lastRequestedFilterKeyRef.current === requestKey) return undefined
    const timer = window.setTimeout(() => {
      lastRequestedFilterKeyRef.current = requestKey
      loadContainers({ includeStats: false }).catch((error) => {
        if (error?.code !== "ERR_CANCELED" && error?.name !== "CanceledError") setAlert({ type: "error", message: getApiError(error) })
      })
    }, search.trim() ? 350 : 0)
    return () => window.clearTimeout(timer)
  }, [inventoryFilterKey, page, pageSize])

  useEffect(() => {
    const handleRealtime = (event) => {
      const eventType = event.detail?.type || ""
      const yardChanged = eventType.startsWith("yard:") || eventType.startsWith("inventory:block_")
      const inventoryChanged = eventType.startsWith("booking:")
        || eventType.startsWith("storage:")
        || ["inventory:container_assigned", "inventory:container_created", "inventory:legacy_container_created", "inventory:updated"].includes(eventType)
      if (!inventoryChanged && !yardChanged) return

      realtimeRefreshFlagsRef.current = {
        inventory: realtimeRefreshFlagsRef.current.inventory || inventoryChanged,
        yard: realtimeRefreshFlagsRef.current.yard || yardChanged,
      }
      if (realtimeRefreshTimerRef.current) window.clearTimeout(realtimeRefreshTimerRef.current)
      realtimeRefreshTimerRef.current = window.setTimeout(() => {
        const flags = realtimeRefreshFlagsRef.current
        realtimeRefreshFlagsRef.current = { inventory: false, yard: false }
        realtimeRefreshTimerRef.current = null
        const jobs = []
        if (flags.inventory) jobs.push(loadContainers({ includeStats: true }))
        if (flags.yard) jobs.push(loadAreas(), loadSummary())
        Promise.all(jobs).catch((error) => {
          if (error?.code !== "ERR_CANCELED" && error?.name !== "CanceledError") {
            setAlert({ type: "error", message: getApiError(error) })
          }
        })
      }, 400)
    }

    window.addEventListener("otli:realtime", handleRealtime)
    return () => {
      window.removeEventListener("otli:realtime", handleRealtime)
      if (realtimeRefreshTimerRef.current) window.clearTimeout(realtimeRefreshTimerRef.current)
    }
  }, [])

  const loadBlocksForArea = async (areaId) => {
    if (!areaId) {
      setModalBlocks([])
      return []
    }

    setLoadingBlocks(true)
    try {
      const { data } = await api.get(`/admin/inventory/areas/${areaId}/blocks`)
      const nextBlocks = data.blocks || []
      setModalBlocks(nextBlocks)
      return nextBlocks
    } catch (error) {
      setAlert({ type: "error", message: getApiError(error) })
      setModalBlocks([])
      return []
    } finally {
      setLoadingBlocks(false)
    }
  }

  const loadBlockSlots = async (blockId) => {
    if (!blockId) {
      setModalSlots([])
      return
    }

    try {
      const { data } = await api.get(`/admin/inventory/blocks/${blockId}/slots`)
      setModalSlots(data.slots || [])
    } catch (error) {
      setModalSlots([])
      setAlert({ type: "error", message: getApiError(error) })
    }
  }

  const openLocationModal = async (container) => {
    setEditingContainer(container)
    setModalOpen(true)
    setModalSlots([])
    setLocationForm({
      areaId: container.area || "",
      blockId: container.block || "",
      bay: container.bay || 1,
      row: container.row || 1,
      tier: container.tier || 1,
    })

    const nextBlocks = await loadBlocksForArea(container.area || "")
    if (container.block && nextBlocks.some((block) => block.id === container.block)) {
      await loadBlockSlots(container.block)
    }
  }

  const closeLocationModal = () => {
    setModalOpen(false)
    setEditingContainer(null)
    setModalBlocks([])
    setModalSlots([])
    setLocationForm({ areaId: "", blockId: "", bay: 1, row: 1, tier: 1 })
  }

  const handleModalAreaChange = async (areaId) => {
    setLocationForm((current) => ({ ...current, areaId, blockId: "", bay: 1, row: 1, tier: 1 }))
    setModalSlots([])
    await loadBlocksForArea(areaId)
  }

  const handleModalBlockChange = async (blockId) => {
    const block = modalBlocks.find((item) => item.id === blockId)
    setLocationForm((current) => ({ ...current, blockId, bay: 1, row: 1, tier: 1 }))
    if (block) await loadBlockSlots(blockId)
  }

  const handleLocationSubmit = async (event) => {
    event.preventDefault()
    if (!editingContainer) return

    try {
      setSavingLocation(true)
      setAlert({ type: "", message: "" })
      await api.patch(`/admin/bookings/${editingContainer.id}/relocate`, {
        areaId: locationForm.areaId,
        blockId: locationForm.blockId,
        bay: Number(locationForm.bay),
        row: Number(locationForm.row),
        tier: Number(locationForm.tier),
      })
      setAlert({ type: "success", message: "Container location updated successfully." })
      closeLocationModal()
      await refreshInventory({ refreshYard: true })
    } catch (error) {
      setAlert({ type: "error", message: getApiError(error) })
    } finally {
      setSavingLocation(false)
    }
  }

  const handleMarkStored = async (container) => {
    if (container.bookingStatus !== "gate_in_approved") return

    try {
      setAlert({ type: "", message: "" })
      await api.patch(`/admin/bookings/${container.id}/store`)
      setAlert({ type: "success", message: "Container marked as stored. Billing was computed and it is now visible in Storage Monitoring." })
      await refreshInventory()
    } catch (error) {
      setAlert({ type: "error", message: getApiError(error) })
    }
  }

  const deleteContainerRecord = async (container) => {
    if (!canDeleteBooking) return
    if (!window.confirm(`Delete booking ${container.bookingReference}? This permanently removes the container booking and its uploaded documents.`)) return

    try {
      setDeletingId(container.id)
      setAlert({ type: "", message: "" })
      const { data } = await api.delete(`/admin/bookings/${container.id}`)
      if (selectedContainer?.id === container.id) setSelectedContainer(null)
      setAlert({ type: "success", message: data.message || "Container booking deleted successfully." })
      await refreshInventory({ refreshYard: true })
    } catch (error) {
      setAlert({ type: "error", message: getApiError(error) })
    } finally {
      setDeletingId("")
    }
  }

  const renderInventoryActions = (container) => {
    const canMarkStored = container.bookingStatus === "gate_in_approved"
                    const canRelocate = ["approved_area_assigned", "gate_in_approved", "stored_in_assigned_area"].includes(container.bookingStatus)
    return (
<TableCrudActions
                        recordLabel={container.containerNumber}
                        onView={() => setSelectedContainer(container)}
                        onEdit={() => openLocationModal(container)}
                        onDelete={() => deleteContainerRecord(container)}
                        editDisabled={!canRelocate}
                        editLabel={canRelocate ? `Edit location for ${container.containerNumber}` : `Location editing is unavailable for ${container.containerNumber} in its current status`}
                        deleteDisabled={!canDeleteBooking}
                        deleteLabel={canDeleteBooking ? `Delete ${container.containerNumber}` : "You do not have permission to delete container bookings"}
                        deleting={deletingId === container.id}
                      >
                        {canMarkStored && (
                          <TableActionButton
                            label={`Mark ${container.containerNumber} as stored`}
                            menuLabel="Mark stored"
                            variant="success"
                            onClick={() => handleMarkStored(container)}
                          >
                            <PackageCheck size={17} aria-hidden="true" />
                          </TableActionButton>
                        )}
                      </TableCrudActions>
    )
  }

  return (
    <div className="space-y-6">
      <div className="card p-5 otli-module-frame">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between otli-module-hero">
          <div>
            <div className="text-sm font-black uppercase tracking-wide text-emerald-700">Inventory Module</div>
            <h1 className="mt-1 text-2xl font-black text-slate-950">Gate-In Container Inventory</h1>
            <p className="mt-1 max-w-4xl text-sm leading-6 text-slate-500">
              Containers appear here immediately after Gate-In approval. The most recently accepted Gate-In record is shown first.
            </p>
          </div>
            <button type="button" onClick={exportAllFiltered} className="btn-secondary shrink-0" disabled={exporting || loading || tableLoading} title="Export all matching inventory containers, across every page">
              <Download size={16} /> {exporting ? "Exporting..." : "Export All Filtered"}
            </button>
          <button type="button" onClick={loadAll} className="btn-secondary shrink-0" disabled={loading || tableLoading}>
            <RefreshCw size={16} className={loading || tableLoading ? "animate-spin" : ""} /> Refresh
          </button>
        </div>

        <div className="otli-kpi-grid mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4 otli-module-kpis otli-module-kpis--icons-leading">
          <StatCard label="Area Capacity" value={`${summary?.totalAreaCapacityTeu || 0} TEU`} icon={Warehouse} />
          <StatCard label="Inventory Containers" value={inventoryStats.totalContainers} icon={MapPin} />
          <StatCard label="Waiting Storage" value={inventoryStats.waitingStorage} icon={PackageCheck} />
          <StatCard label="Inventory TEU" value={Math.round(inventoryStats.inventoryTeu * 100) / 100} icon={CalendarClock} />
        </div>

        <div className="mt-4">
          <Alert type={alert.type}>{alert.message}</Alert>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-slate-200 p-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h2 className="text-lg font-black text-slate-950">Accepted Gate-In Inventory</h2>
            <p className="text-sm font-semibold text-slate-500">
              Search and filter containers before opening location or storage actions.
            </p>
          </div>

          <TableToolbar>
            <TableSearchField
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search container, booking, client..."
                ariaLabel="Search records"
              />

            <div className="relative otli-filter-control shrink-0" ref={filterRef}>
              <TableFilterButton open={showFilters} onClick={() => setShowFilters((current) => !current)} label="Filter" />

              {showFilters && (
                <FilterDropdownPortal open={showFilters} anchorRef={filterRef} onClose={() => setShowFilters(false)} className="w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="text-xs font-black uppercase tracking-wide text-slate-500">Inventory Filters</div>
                    <button
                      type="button"
                      className="text-xs font-black text-emerald-700"
                      onClick={() => {
                        setSelectedAreaId("")
                        setSelectedStatus("all")
                      }}
                    >
                      Reset
                    </button>
                  </div>

                  <div className="space-y-4">
                    <Field label="Area">
                      <select className="input" value={selectedAreaId} onChange={(event) => setSelectedAreaId(event.target.value)}>
                        <option value="">All assigned areas</option>
                        {areas.map((area) => <option key={area.id} value={area.id}>{area.name}</option>)}
                      </select>
                    </Field>
                    <Field label="Status">
                      <select className="input" value={selectedStatus} onChange={(event) => setSelectedStatus(event.target.value)}>
                        <option value="all">All inventory statuses</option>
                        {bookingStatusesForInventory.map((status) => <option key={status} value={status}>{statusLabel[status]}</option>)}
                      </select>
                    </Field>
                  </div>
                </FilterDropdownPortal>
              )}
            </div>
          </TableToolbar>
        </div>

        <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold text-slate-500">
          Showing {filteredContainers.length} of {paginationMeta.total} matching containers • {inventoryStats.totalContainers} total in inventory{inventoryTruncated ? " • result limit reached; refine filters to narrow the list" : ""}
        </div>

        <div className="space-y-3 p-3 md:hidden" aria-label="Inventory container records">
          {containerPagination.paginatedItems.map((container) => (
            <OperationalRecordCard
              key={container.id}
              eyebrow={container.bookingReference}
              title={container.containerNumber}
              subtitle={container.clientName || "Client"}
              onOpen={() => setSelectedContainer(container)}
              actions={renderInventoryActions(container)}
              status={
                <>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClass(container.bookingStatus)}`}>{statusLabel[container.bookingStatus] || container.bookingStatus}</span>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${billingClass(container.billingStatus)}`}>{billingLabel[container.billingStatus] || container.billingStatus}</span>
                  {container.isOverstaying && <span className="rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700">Overstaying</span>}
                </>
              }
            >
              <RecordCardField label="Yard location">{[container.areaName || "Not assigned", container.blockCode || container.blockName, container.slotNumber ? `Slot ${container.slotNumber}` : "No slot"].filter(Boolean).join(" · ")}</RecordCardField>
              <RecordCardField label="Size / type">{container.containerSize}ft · {String(container.containerType || "").replaceAll("_", " ")}</RecordCardField>
              <RecordCardField label="Classification">{String(container.containerLoadStatus || container.containerStatus || "Unknown").replaceAll("_", " ")} · {String(container.rateType || "Unknown").replaceAll("_", " ")}</RecordCardField>
              <RecordCardField label="Gate-In date">{formatDate(container.inventoryEnteredAt || container.gateInApprovedAt || container.storedAt)}</RecordCardField>
              <RecordCardField label="Stored at">{container.storedAt ? formatDate(container.storedAt) : "Not yet stored"}</RecordCardField>
            </OperationalRecordCard>
          ))}
          {!tableLoading && containerPagination.paginatedItems.length === 0 && <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">No containers found for the selected filters.</p>}
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table data-mobile-view="scroll" className="otli-data-table w-full min-w-[1180px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Booking / Container</th>
                <th className="px-5 py-3">Client</th>
                <th className="px-5 py-3">Assigned Location</th>
                <th className="px-5 py-3">Size / Type</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Billing</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {(loading || tableLoading) && filteredContainers.length === 0 && <TableLoadingRow colSpan={7} rows={7} actionColumn label="Loading inventory containers" />}
              {filteredContainers.length === 0 && !loading && !tableLoading && (
                <tr>
                  <td colSpan="7" className="px-5 py-10 text-center font-bold text-slate-500">No Gate-In accepted containers found.</td>
                </tr>
              )}
              {containerPagination.paginatedItems.map((container) => {

                return (
                  <tr key={container.id} className="align-top hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <div className="font-black text-slate-950">{container.containerNumber}</div>
                      <div className="text-xs font-semibold text-slate-500">{container.bookingReference}</div>
                      <div className="mt-1 text-xs font-bold text-emerald-700">Gate-In accepted: {formatDate(container.inventoryEnteredAt || container.gateInApprovedAt || container.storedAt)}</div>
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-600">{container.clientName || "-"}</td>
                    <td className="px-5 py-4 font-semibold text-slate-600">
                      <div>{container.areaName || "No area"}</div>
                      <div className="text-xs text-slate-500">{container.blockCode || container.blockName || "No block"}</div>
                      <div className="mt-1 rounded-xl bg-slate-50 px-3 py-2 text-xs font-black text-slate-500">{container.slotNumber || "No slot"}</div>
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-600">{container.containerSize}ft • {container.containerType?.replace("_", " ")}</td>
                    <td className="px-5 py-4"><span className={`rounded-full px-3 py-1 text-xs font-black ${statusClass(container.bookingStatus)}`}>{statusLabel[container.bookingStatus] || container.bookingStatus}</span></td>
                    <td className="px-5 py-4"><span className={`rounded-full px-3 py-1 text-xs font-black ${billingClass(container.billingStatus)}`}>{billingLabel[container.billingStatus] || container.billingStatus}</span></td>
                    <td className="px-5 py-4">
                      {renderInventoryActions(container)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <Pagination {...containerPagination} />
      </div>


      {selectedContainer && (
        <div className="fixed inset-0 z-[9997] grid place-items-center bg-slate-950/[0.55] p-4 backdrop-blur-sm">
          <div className="w-full max-w-3xl overflow-hidden rounded-[1.5rem] bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
              <div>
                <div className="text-xs font-black uppercase tracking-wide text-emerald-700">Inventory Details</div>
                <h2 className="mt-1 text-2xl font-black text-slate-950">{selectedContainer.containerNumber}</h2>
                <p className="mt-1 text-sm font-semibold text-slate-500">{selectedContainer.bookingReference} • {selectedContainer.clientName || "Client"}</p>
              </div>
              <ModalCloseButton onClick={() => setSelectedContainer(null)} label="Close inventory details" />
            </div>
            <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
              <Detail label="Booking Status" value={statusLabel[selectedContainer.bookingStatus] || selectedContainer.bookingStatus} />
              <Detail label="Billing Status" value={billingLabel[selectedContainer.billingStatus] || selectedContainer.billingStatus} />
              <Detail label="Container" value={`${selectedContainer.containerSize}ft • ${String(selectedContainer.containerType || "").replaceAll("_", " ")}`} />
              <Detail label="Yard Area" value={selectedContainer.areaName} />
              <Detail label="Block" value={selectedContainer.blockCode || selectedContainer.blockName} />
              <Detail label="Slot" value={selectedContainer.slotNumber} />
              <Detail label="Gate-In Accepted" value={formatDate(selectedContainer.inventoryEnteredAt || selectedContainer.gateInApprovedAt)} />
              <Detail label="Stored At" value={formatDate(selectedContainer.storedAt)} />
              <Detail label="Date Out" value={formatDate(selectedContainer.outDate)} />
            </div>
          </div>
        </div>
      )}

      <LocationModal
        open={modalOpen}
        container={editingContainer}
        areas={areas}
        blocks={modalBlocks}
        slots={modalSlots}
        loadingBlocks={loadingBlocks}
        saving={savingLocation}
        onClose={closeLocationModal}
        onAreaChange={handleModalAreaChange}
        onBlockChange={handleModalBlockChange}
        onSubmit={handleLocationSubmit}
        form={locationForm}
        setForm={setLocationForm}
      />
    </div>
  )
}

const Detail = ({ label, value }) => (
  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
    <div className="text-xs font-black uppercase tracking-wide text-slate-400">{label}</div>
    <div className="mt-1 break-words text-sm font-bold text-slate-800">{value || "N/A"}</div>
  </div>
)

export default AdminInventory
