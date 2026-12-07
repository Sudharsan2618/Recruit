"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Search, Users, TrendingUp, GraduationCap, Download, Loader2, ArrowRight } from "lucide-react"
import {
  getProgressByCourse, getProgressEnrollments,
  type CourseProgressRow, type EnrollmentProgressRow,
} from "@/lib/api"
import { DashboardSkeleton } from "@/components/skeletons"
import { TablePagination } from "@/components/table-pagination"

const statusColors: Record<string, string> = {
  in_progress: "bg-primary/10 text-primary",
  completed: "bg-success/10 text-success",
  expired: "bg-destructive/10 text-destructive",
  dropped: "bg-muted text-muted-foreground",
}

function fmtDate(iso: string | null) {
  if (!iso) return "—"
  return iso.slice(0, 10)
}

function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  const esc = (v: any) => {
    const s = String(v ?? "")
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const csv = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n")
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function StudentProgress() {
  const [tab, setTab] = useState("courses")
  const [courses, setCourses] = useState<CourseProgressRow[]>([])
  const [loadingCourses, setLoadingCourses] = useState(true)

  const [rows, setRows] = useState<EnrollmentProgressRow[]>([])
  const [total, setTotal] = useState(0)
  const [loadingRows, setLoadingRows] = useState(false)
  const [courseFilter, setCourseFilter] = useState("all")
  const [search, setSearch] = useState("")
  const [searchDebounced, setSearchDebounced] = useState("")
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    getProgressByCourse()
      .then((res) => setCourses(res.courses))
      .catch((e) => console.error("Failed to load course progress:", e))
      .finally(() => setLoadingCourses(false))
  }, [])

  useEffect(() => {
    const t = setTimeout(() => setSearchDebounced(search), 400)
    return () => clearTimeout(t)
  }, [search])
  useEffect(() => { setPage(1) }, [courseFilter, searchDebounced])

  const loadRows = useCallback(() => {
    setLoadingRows(true)
    getProgressEnrollments({
      course_id: courseFilter === "all" ? undefined : Number(courseFilter),
      search: searchDebounced,
      limit: pageSize,
      offset: (page - 1) * pageSize,
    })
      .then((res) => { setRows(res.rows); setTotal(res.total) })
      .catch((e) => console.error("Failed to load progress rows:", e))
      .finally(() => setLoadingRows(false))
  }, [courseFilter, searchDebounced, page, pageSize])

  useEffect(() => { if (tab === "students") loadRows() }, [tab, loadRows])

  // Summary
  const totalEnrolled = courses.reduce((s, c) => s + c.enrolled, 0)
  const totalCompleted = courses.reduce((s, c) => s + c.completed, 0)
  const avgCompletion = totalEnrolled > 0
    ? Math.round(courses.reduce((s, c) => s + c.avg_progress * c.enrolled, 0) / totalEnrolled)
    : 0

  function viewCourseStudents(courseId: number) {
    setCourseFilter(String(courseId))
    setSearch("")
    setTab("students")
  }

  function exportCourses() {
    downloadCSV(
      "course-progress.csv",
      ["Course", "Published", "Enrolled", "Avg %", "Completed", "In progress", "Not started"],
      courses.map((c) => [c.title, c.is_published ? "Yes" : "No", c.enrolled, c.avg_progress, c.completed, c.in_progress, c.not_started]),
    )
  }

  async function exportStudents() {
    setDownloading(true)
    try {
      const res = await getProgressEnrollments({
        course_id: courseFilter === "all" ? undefined : Number(courseFilter),
        search: searchDebounced,
        limit: 5000,
      })
      downloadCSV(
        "student-progress.csv",
        ["Student", "Email", "Course", "Status", "Overall %", "Modules completed", "Total modules", "Lessons completed", "Total lessons", "Enrolled", "Last active"],
        res.rows.map((r) => [
          r.name, r.email, r.course_title, r.status, r.progress_percentage,
          r.completed_modules, r.total_modules, r.completed_lessons, r.total_lessons,
          fmtDate(r.enrolled_at), fmtDate(r.last_active),
        ]),
      )
    } catch (e) {
      console.error("Export failed:", e)
    } finally {
      setDownloading(false)
    }
  }

  if (loadingCourses) return <DashboardSkeleton />

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Student Progress</h1>
        <p className="text-muted-foreground">Track completion by course and by student, and export the data.</p>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardContent className="flex items-center gap-3 p-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10"><Users className="h-5 w-5 text-primary" /></div>
          <div><p className="text-2xl font-bold text-foreground">{totalEnrolled}</p><p className="text-xs text-muted-foreground">Enrollments</p></div>
        </CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 p-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10"><TrendingUp className="h-5 w-5 text-accent" /></div>
          <div><p className="text-2xl font-bold text-foreground">{avgCompletion}%</p><p className="text-xs text-muted-foreground">Avg completion</p></div>
        </CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 p-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10"><GraduationCap className="h-5 w-5 text-success" /></div>
          <div><p className="text-2xl font-bold text-foreground">{totalCompleted}</p><p className="text-xs text-muted-foreground">Completed</p></div>
        </CardContent></Card>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="courses">By Course</TabsTrigger>
          <TabsTrigger value="students">By Student</TabsTrigger>
        </TabsList>

        {/* ── By Course ── */}
        <TabsContent value="courses" className="mt-4 flex flex-col gap-3">
          <div className="flex justify-end">
            <Button variant="outline" size="sm" className="gap-1.5" onClick={exportCourses} disabled={!courses.length}>
              <Download className="h-3.5 w-3.5" /> Download CSV
            </Button>
          </div>
          <Card><CardContent className="p-0 overflow-x-auto">
            <Table className="min-w-[760px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Course</TableHead>
                  <TableHead>Enrolled</TableHead>
                  <TableHead>Avg completion</TableHead>
                  <TableHead>Completed</TableHead>
                  <TableHead className="hidden md:table-cell">In progress</TableHead>
                  <TableHead className="hidden md:table-cell">Not started</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {courses.map((c) => (
                  <TableRow key={c.course_id}>
                    <TableCell>
                      <p className="font-medium text-foreground">{c.title}</p>
                      {!c.is_published && <Badge variant="outline" className="mt-1 text-[10px]">Draft</Badge>}
                    </TableCell>
                    <TableCell className="text-sm">{c.enrolled}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 w-36">
                        <Progress value={c.avg_progress} className="h-1.5" />
                        <span className="text-xs text-muted-foreground w-10 text-right">{c.avg_progress}%</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{c.completed}</TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground md:table-cell">{c.in_progress}</TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground md:table-cell">{c.not_started}</TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="ghost" className="gap-1 text-xs" disabled={!c.enrolled} onClick={() => viewCourseStudents(c.course_id)}>
                        Students <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {courses.length === 0 && (
                  <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No courses found.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent></Card>
        </TabsContent>

        {/* ── By Student ── */}
        <TabsContent value="students" className="mt-4 flex flex-col gap-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search student name or email..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <Select value={courseFilter} onValueChange={setCourseFilter}>
              <SelectTrigger className="w-full sm:w-64"><SelectValue placeholder="All courses" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All courses</SelectItem>
                {courses.filter((c) => c.enrolled > 0).map((c) => (
                  <SelectItem key={c.course_id} value={String(c.course_id)}>{c.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" className="gap-1.5 shrink-0" onClick={exportStudents} disabled={downloading}>
              {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />} Download CSV
            </Button>
          </div>

          <div className="text-xs text-muted-foreground">{total} enrollments</div>

          <Card><CardContent className="p-0 overflow-x-auto">
            {loadingRows ? (
              <div className="flex items-center justify-center py-12"><Loader2 className="h-5 w-5 animate-spin text-primary mr-2" /><span className="text-sm text-muted-foreground">Loading...</span></div>
            ) : (
              <Table className="min-w-[860px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Course</TableHead>
                    <TableHead>Modules</TableHead>
                    <TableHead>Lessons</TableHead>
                    <TableHead>Overall</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden lg:table-cell">Last active</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.enrollment_id}>
                      <TableCell>
                        <p className="font-medium text-foreground truncate max-w-[180px]">{r.name}</p>
                        <p className="text-xs text-muted-foreground truncate max-w-[180px]">{r.email}</p>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-[180px] truncate">{r.course_title}</TableCell>
                      <TableCell className="text-sm">{r.completed_modules}/{r.total_modules}</TableCell>
                      <TableCell className="text-sm">{r.completed_lessons}/{r.total_lessons}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 w-32">
                          <Progress value={r.progress_percentage} className="h-1.5" />
                          <span className="text-xs text-muted-foreground w-10 text-right">{Math.round(r.progress_percentage)}%</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={statusColors[r.status] || "bg-muted text-muted-foreground"}>
                          {r.status.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">{fmtDate(r.last_active)}</TableCell>
                    </TableRow>
                  ))}
                  {rows.length === 0 && (
                    <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No enrollments found.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            )}
            {!loadingRows && total > 0 && (
              <TablePagination total={total} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
            )}
          </CardContent></Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
