<#
.SYNOPSIS
  End-to-end API smoke test for the TaskFlow backend.

.EXAMPLE
  .\smoke-test.ps1
  .\smoke-test.ps1 -Api https://my-api.onrender.com -Frontend https://my-app.vercel.app

.NOTES
  Needs the seeded demo data (SEED_DEMO_DATA=true) for the admin checks.
  The last section hits the login rate limit on purpose, so wait about a minute
  before running the script again.
#>
param(
  [string]$Api = "http://localhost:3001",
  [string]$Frontend = "",
  [string]$AdminEmail = "admin@taskflow.dev",
  [string]$AdminPassword = "Admin@12345"
)

$ErrorActionPreference = "Stop"
$script:pass = 0
$script:fail = 0
$Api = $Api.TrimEnd("/")

function Invoke-Api {
  param(
    [string]$Method,
    [string]$Path,
    $Body = $null,
    [string]$Token = "",
    [hashtable]$Headers = @{}
  )
  $p = @{
    Method          = $Method
    Uri             = "$Api$Path"
    UseBasicParsing = $true
    ContentType     = "application/json"
    Headers         = @{}
  }
  foreach ($k in $Headers.Keys) { $p.Headers[$k] = $Headers[$k] }
  if ($Token) { $p.Headers["Authorization"] = "Bearer $Token" }
  if ($null -ne $Body) { $p.Body = ($Body | ConvertTo-Json -Depth 5) }

  try {
    $r = Invoke-WebRequest @p
    $status = [int]$r.StatusCode
    $content = $r.Content
    $respHeaders = $r.Headers
  } catch {
    $resp = $_.Exception.Response
    if ($null -eq $resp) { throw }
    $status = [int]$resp.StatusCode
    $content = $_.ErrorDetails.Message
    $respHeaders = $resp.Headers
  }

  $json = $null
  if ($content) { try { $json = $content | ConvertFrom-Json } catch {} }
  [pscustomobject]@{ Status = $status; Json = $json; Raw = $content; Headers = $respHeaders }
}

function Assert-That {
  param([string]$Name, [bool]$Condition, [string]$Detail = "")
  if ($Condition) {
    $script:pass++
    Write-Host "  PASS  $Name" -ForegroundColor Green
  } else {
    $script:fail++
    Write-Host "  FAIL  $Name  $Detail" -ForegroundColor Red
  }
}

function Write-Section([string]$Title) { Write-Host "`n== $Title ==" -ForegroundColor Cyan }

function Get-Token([string]$Email, [string]$Password) {
  $r = Invoke-Api POST "/auth/login" @{ email = $Email; password = $Password }
  if ($r.Status -eq 200) { return $r.Json.accessToken }
  return ""
}

Write-Host "Target API: $Api"
try {
  $health = Invoke-Api GET "/health"
} catch {
  Write-Host "Cannot reach $Api : $($_.Exception.Message)" -ForegroundColor Red
  exit 1
}

# ---------------------------------------------------------------------------
Write-Section "Platform"
Assert-That "GET /health returns 200 with status ok" ($health.Status -eq 200 -and $health.Json.status -eq "ok") "got $($health.Status)"
Assert-That "helmet: X-Powered-By is absent" (-not $health.Headers["X-Powered-By"])
Assert-That "helmet: X-Content-Type-Options is nosniff" ([string]$health.Headers["X-Content-Type-Options"] -eq "nosniff")

$notFound = Invoke-Api GET "/this-route-does-not-exist"
$props = @()
if ($notFound.Json) { $props = $notFound.Json.PSObject.Properties.Name }
$shape = @("statusCode", "message", "error", "path", "timestamp")
$missing = @($shape | Where-Object { $props -notcontains $_ })
Assert-That "unknown route: 404 with the standard error shape" ($notFound.Status -eq 404 -and $missing.Count -eq 0) "status $($notFound.Status), missing: $($missing -join ',')"

$evil = Invoke-Api GET "/health" -Headers @{ Origin = "http://evil.example.com" }
Assert-That "CORS: a foreign origin gets no allow-origin header" (-not $evil.Headers["Access-Control-Allow-Origin"])
if ($Frontend) {
  $origin = $Frontend.TrimEnd("/")
  $good = Invoke-Api GET "/health" -Headers @{ Origin = $origin }
  Assert-That "CORS: the frontend origin is allowed" ([string]$good.Headers["Access-Control-Allow-Origin"] -eq $origin) "got '$($good.Headers['Access-Control-Allow-Origin'])'"
}
$docs = Invoke-Api GET "/docs"
Assert-That "Swagger UI loads at /docs" ($docs.Status -eq 200) "got $($docs.Status)"

# ---------------------------------------------------------------------------
Write-Section "Registration"
$stamp = Get-Date -Format "yyyyMMddHHmmss"
$emailA = "qa.a.${stamp}@example.com"
$emailB = "qa.b.${stamp}@example.com"
$pw = "Passw0rdOK"

$regA = Invoke-Api POST "/auth/register" @{ name = "QA User A"; email = $emailA.ToUpper(); password = $pw }
Assert-That "register returns 201 with token and user" ($regA.Status -eq 201 -and $regA.Json.accessToken -and $regA.Json.user.role -eq "USER") "got $($regA.Status)"
Assert-That "register never returns passwordHash" ($regA.Raw -notmatch "passwordHash")
Assert-That "register normalizes the email to lowercase" ($regA.Json.user.email -eq $emailA) "got $($regA.Json.user.email)"

$dup = Invoke-Api POST "/auth/register" @{ name = "QA User A"; email = $emailA; password = $pw }
Assert-That "duplicate email returns 409" ($dup.Status -eq 409) "got $($dup.Status)"

$weak = Invoke-Api POST "/auth/register" @{ name = "Weak"; email = "weak.${stamp}@example.com"; password = "onlyletters" }
Assert-That "password without a number returns 400" ($weak.Status -eq 400) "got $($weak.Status)"

$role = Invoke-Api POST "/auth/register" @{ name = "Hacker"; email = "hacker.${stamp}@example.com"; password = $pw; role = "ADMIN" }
Assert-That "role in the body is rejected with 400" ($role.Status -eq 400) "got $($role.Status)"

$badEmail = Invoke-Api POST "/auth/register" @{ name = "Bad Email"; email = "not-an-email"; password = $pw }
Assert-That "invalid email returns 400" ($badEmail.Status -eq 400) "got $($badEmail.Status)"

$regB = Invoke-Api POST "/auth/register" @{ name = "QA User B"; email = $emailB; password = $pw }
Assert-That "second user registers" ($regB.Status -eq 201) "got $($regB.Status)"

# ---------------------------------------------------------------------------
Write-Section "Login and tokens"
$tokenA = Get-Token $emailA $pw
$tokenB = Get-Token $emailB $pw
Assert-That "login returns a token" ($tokenA.Length -gt 20 -and $tokenB.Length -gt 20)

$spaced = Invoke-Api POST "/auth/login" @{ email = "  $($emailA.ToUpper())  "; password = $pw }
Assert-That "login trims and lowercases the email" ($spaced.Status -eq 200) "got $($spaced.Status)"

$wrong = Invoke-Api POST "/auth/login" @{ email = $emailA; password = "WrongPass1" }
$unknown = Invoke-Api POST "/auth/login" @{ email = "nobody.${stamp}@example.com"; password = "WrongPass1" }
Assert-That "wrong password returns 401" ($wrong.Status -eq 401) "got $($wrong.Status)"
Assert-That "unknown email returns 401 with the SAME message" ($unknown.Status -eq 401 -and ($unknown.Json.message -eq $wrong.Json.message)) "'$($unknown.Json.message)' vs '$($wrong.Json.message)'"

$meNone = Invoke-Api GET "/auth/me"
Assert-That "/auth/me without a token returns 401" ($meNone.Status -eq 401) "got $($meNone.Status)"
$me = Invoke-Api GET "/auth/me" -Token $tokenA
Assert-That "/auth/me with a token returns the user, no hash" ($me.Status -eq 200 -and $me.Json.email -eq $emailA -and $me.Raw -notmatch "passwordHash") "got $($me.Status)"
$tampered = $tokenA.Substring(0, $tokenA.Length - 3) + "abc"
$meBad = Invoke-Api GET "/auth/me" -Token $tampered
Assert-That "tampered token returns 401" ($meBad.Status -eq 401) "got $($meBad.Status)"
$basic = Invoke-Api GET "/auth/me" -Headers @{ Authorization = "Basic abc" }
Assert-That "wrong auth scheme returns 401" ($basic.Status -eq 401) "got $($basic.Status)"
$tasksNone = Invoke-Api GET "/tasks"
Assert-That "/tasks without a token returns 401" ($tasksNone.Status -eq 401) "got $($tasksNone.Status)"

# ---------------------------------------------------------------------------
Write-Section "Task create and validation"
$create = Invoke-Api POST "/tasks" @{ title = "QA task alpha"; description = "created by the smoke test"; status = "IN_PROGRESS"; dueDate = "2026-12-31" } -Token $tokenA
Assert-That "create returns 201" ($create.Status -eq 201) "got $($create.Status)"
Assert-That "dueDate is returned as a plain date" ($create.Raw -match '"dueDate":"2026-12-31"') $create.Raw
Assert-That "response never exposes userId" ($create.Raw -notmatch "userId")
$taskId = $create.Json.id

$cases = @(
  @{ name = "empty title"; body = @{ title = "" } },
  @{ name = "121 character title"; body = @{ title = ("a" * 121) } },
  @{ name = "invalid status"; body = @{ title = "x"; status = "DONE" } },
  @{ name = "impossible date 2026-02-30"; body = @{ title = "x"; dueDate = "2026-02-30" } },
  @{ name = "unknown field userId"; body = @{ title = "x"; userId = "123" } }
)
foreach ($case in $cases) {
  $r = Invoke-Api POST "/tasks" $case.body -Token $tokenA
  Assert-That "create rejects: $($case.name)" ($r.Status -eq 400) "got $($r.Status)"
}

# ---------------------------------------------------------------------------
Write-Section "List, filter, search, sort, pagination"
$list = Invoke-Api GET "/tasks?limit=5&page=1" -Token $tokenA
Assert-That "list returns data and meta" ($list.Status -eq 200 -and $list.Json.meta.total -ge 1 -and $list.Json.meta.limit -eq 5 -and $list.Json.meta.page -eq 1) "got $($list.Status)"
Assert-That "meta.totalPages is present" ($null -ne $list.Json.meta.totalPages)

foreach ($q in @("limit=100", "limit=0", "page=0", "sortBy=password", "order=sideways", "status=NOPE", "scope=everything")) {
  $r = Invoke-Api GET "/tasks?$q" -Token $tokenA
  Assert-That "invalid query rejected: $q" ($r.Status -eq 400) "got $($r.Status)"
}

$byStatus = Invoke-Api GET "/tasks?status=IN_PROGRESS" -Token $tokenA
$wrongStatus = @($byStatus.Json.data | Where-Object { $_.status -ne "IN_PROGRESS" })
Assert-That "status filter only returns that status" ($byStatus.Status -eq 200 -and $byStatus.Json.data.Count -ge 1 -and $wrongStatus.Count -eq 0)

$search = Invoke-Api GET "/tasks?search=ALPHA" -Token $tokenA
$hit = @($search.Json.data | Where-Object { $_.id -eq $taskId })
Assert-That "search is case-insensitive" ($hit.Count -eq 1)
$wild = Invoke-Api GET "/tasks?search=%25" -Token $tokenA
Assert-That "search treats % as a literal, not a wildcard" ($wild.Status -eq 200 -and $wild.Json.meta.total -eq 0) "total $($wild.Json.meta.total)"
$sorted = Invoke-Api GET "/tasks?sortBy=dueDate&order=asc" -Token $tokenA
Assert-That "sorting by dueDate works" ($sorted.Status -eq 200)

# ---------------------------------------------------------------------------
Write-Section "Update"
$upd = Invoke-Api PUT "/tasks/$taskId" @{ status = "COMPLETED" } -Token $tokenA
Assert-That "partial update of status returns 200" ($upd.Status -eq 200 -and $upd.Json.status -eq "COMPLETED" -and $upd.Json.title -eq "QA task alpha") "got $($upd.Status)"
$emptyBody = Invoke-Api PUT "/tasks/$taskId" @{} -Token $tokenA
Assert-That "empty update body returns 400" ($emptyBody.Status -eq 400) "got $($emptyBody.Status)"
$nullTitle = Invoke-Api PUT "/tasks/$taskId" @{ title = $null } -Token $tokenA
Assert-That "title null returns 400, not 500" ($nullTitle.Status -eq 400) "got $($nullTitle.Status)"
$clear = Invoke-Api PUT "/tasks/$taskId" @{ dueDate = $null } -Token $tokenA
Assert-That "dueDate null clears the date" ($clear.Status -eq 200 -and $clear.Raw -match '"dueDate":null') $clear.Raw

# ---------------------------------------------------------------------------
Write-Section "Isolation between users"
$listB = Invoke-Api GET "/tasks?limit=50" -Token $tokenB
$leak = @($listB.Json.data | Where-Object { $_.id -eq $taskId })
Assert-That "user B does not see user A's task" ($listB.Status -eq 200 -and $leak.Count -eq 0)
$putB = Invoke-Api PUT "/tasks/$taskId" @{ title = "hijacked" } -Token $tokenB
Assert-That "user B cannot update A's task (404)" ($putB.Status -eq 404) "got $($putB.Status)"
$delB = Invoke-Api DELETE "/tasks/$taskId" -Token $tokenB
Assert-That "user B cannot delete A's task (404)" ($delB.Status -eq 404) "got $($delB.Status)"
$scopeUser = Invoke-Api GET "/tasks?scope=all" -Token $tokenB
Assert-That "a normal user asking for scope=all gets 403" ($scopeUser.Status -eq 403) "got $($scopeUser.Status)"

# ---------------------------------------------------------------------------
Write-Section "Admin"
$tokenAdmin = Get-Token $AdminEmail $AdminPassword
if (-not $tokenAdmin) {
  Write-Host "  SKIP  admin login failed (is SEED_DEMO_DATA=true?)" -ForegroundColor Yellow
} else {
  $all = Invoke-Api GET "/tasks?scope=all&search=alpha&limit=50" -Token $tokenAdmin
  $found = @($all.Json.data | Where-Object { $_.id -eq $taskId })
  Assert-That "admin scope=all sees another user's task with owner info" ($all.Status -eq 200 -and $found.Count -eq 1 -and $found[0].owner.email -eq $emailA) "got $($all.Status)"
  $own = Invoke-Api GET "/tasks?search=alpha&limit=50" -Token $tokenAdmin
  $ownLeak = @($own.Json.data | Where-Object { $_.id -eq $taskId })
  Assert-That "admin default scope returns only the admin's own tasks" ($own.Status -eq 200 -and $ownLeak.Count -eq 0)
  $adminPut = Invoke-Api PUT "/tasks/$taskId" @{ title = "QA task alpha (edited by admin)" } -Token $tokenAdmin
  Assert-That "admin can update any task" ($adminPut.Status -eq 200) "got $($adminPut.Status)"
  $adminDel = Invoke-Api DELETE "/tasks/$taskId" -Token $tokenAdmin
  Assert-That "admin can delete any task" ($adminDel.Status -eq 204) "got $($adminDel.Status)"
}

# ---------------------------------------------------------------------------
Write-Section "Delete"
$t2 = Invoke-Api POST "/tasks" @{ title = "QA task beta" } -Token $tokenA
$del = Invoke-Api DELETE "/tasks/$($t2.Json.id)" -Token $tokenA
Assert-That "delete returns 204" ($del.Status -eq 204) "got $($del.Status)"
$delAgain = Invoke-Api DELETE "/tasks/$($t2.Json.id)" -Token $tokenA
Assert-That "deleting again returns 404" ($delAgain.Status -eq 404) "got $($delAgain.Status)"
$badId = Invoke-Api DELETE "/tasks/not-a-uuid" -Token $tokenA
Assert-That "invalid id returns 400" ($badId.Status -eq 400) "got $($badId.Status)"

# ---------------------------------------------------------------------------
Write-Section "Rate limiting (runs last)"
$codes = 1..12 | ForEach-Object { (Invoke-Api POST "/auth/login" @{ email = "nobody@example.com"; password = "WrongPass1" }).Status }
Assert-That "repeated logins eventually return 429" ($codes -contains 429) "codes: $($codes -join ',')"
$healthAfter = Invoke-Api GET "/health"
Assert-That "/health is not throttled" ($healthAfter.Status -eq 200)

# ---------------------------------------------------------------------------
Write-Host ""
$color = "Green"
if ($script:fail -gt 0) { $color = "Red" }
Write-Host "Result: $($script:pass) passed, $($script:fail) failed" -ForegroundColor $color
Write-Host "Test users left behind: $emailA, $emailB (delete them from the database if you like)."
if ($script:fail -gt 0) { exit 1 }
