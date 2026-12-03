# Requirements Document
# Veridian IT Support Agent — Assignment 2

## 1. Extracted Policies

| ID | Category | Self-Service | Routing | Approval Required |
|---|---|---|---|---|
| KB-01 | Password Reset | Partial (self-service for reset; IT for lockout) | IT Support | No |
| KB-02 | VPN Access | No | IT (FT auto); Manager→IT (Contractor) | Manager approval (contractors only) |
| KB-03 | Laptop Replacement | No | IT + Finance (early) | Finance (early replacement) |
| KB-04 | Software Installation | Yes (catalog only) | IT Security (non-catalog) | IT Security review (non-catalog) |
| KB-05 | Printer Troubleshooting | Partial (steps 1–2 self-service) | IT for persistent issues | No |
| KB-06 | Email Mailbox Quota | Partial (archiving self-service) | Manager → IT | Manager approval (>25GB) |
| KB-07 | Guest Wi-Fi | Yes (front-desk kiosk) | None — kiosk | No |
| KB-08 | Expense Software | No (new access → Finance) | Finance (new); IT (existing login/tech) | Finance (new access) |
| KB-09 | Security Incident | No | IT Security (immediate escalation) | N/A — emergency |
| KB-10 | WFH Equipment | No | Manager → Finance → IT | Manager + Finance |
| ASSET-01 | Asset Management | No | IT + Finance | Finance (early hardware replacement) |

---

## 2. All 15 Employee Requests

| Request ID | Employee | Category | Status |
|---|---|---|---|
| REQ-01 | Aditi Sharma | Laptop Replacement | Open |
| REQ-02 | Rohan Patel | Guest Wi-Fi | Resolved |
| REQ-03 | Karan Mehta | Password Reset | In Progress |
| REQ-04 | Priya Nair | Software Installation | Pending Security Review |
| REQ-05 | Sanjay Oberoi | VPN Access | Resolved |
| REQ-06 | Meera Iyer | Printer Troubleshooting | Open |
| REQ-07 | Deepak Rao | WFH Equipment | Pending Approval |
| REQ-08 | Anjali Singh | Security Incident | Escalated to Security |
| REQ-09 | Rahul Verma | Email Mailbox Quota | Open |
| REQ-10 | Kavya Reddy | Unknown (Admin Access) | Escalated |
| REQ-11 | Arjun Contractor | VPN Access (Contractor) | Pending Manager Approval |
| REQ-12 | Pooja Sharma | Expense Software | Open |
| REQ-13 | Nikhil Gupta | Laptop Replacement | Open |
| REQ-14 | Sneha Joshi | Software Installation | Pending Security Review |
| REQ-15 | Vikram Singh | Unknown / Vague | Open |

---

## 3. Controlled Agent Decision States

| Decision | When to Use |
|---|---|
| `RESOLVE_DIRECTLY` | Issue fully resolved by supplied policy; no action needed beyond instructions |
| `PROVIDE_INSTRUCTIONS` | Employee must follow a documented self-service or procedural step |
| `REQUEST_MORE_INFORMATION` | Required information is missing to make the next decision |
| `ROUTE_TO_DEPARTMENT` | Another department (Finance, Security, Manager) owns the request |
| `CREATE_TICKET` | Issue requires IT investigation or intervention |
| `ESCALATE_TO_HUMAN` | Unclear policy, approval conflict, or out-of-scope request needing human judgment |
| `SECURITY_ESCALATION` | Suspected phishing, malware, or unauthorized access — immediate action required |

---

## 4. What the Agent IS Allowed to Do

- Retrieve and cite knowledge base policies (KB-01 to KB-10, ASSET-01)
- Provide documented self-service instructions (password reset portal, printer steps, guest Wi-Fi kiosk)
- Guide employees through documented troubleshooting sequences
- Create structured prototype support tickets
- Ask follow-up questions when required information is missing (minimum necessary questions only)
- Route to Finance, Manager, or IT Security when policy requires it
- Escalate suspected security incidents to security@veridian-corp.example
- Display source citation with every policy-based answer
- Record audit trail for every agent decision

## 5. What the Agent is NOT Allowed to Do

- Invent policies, procedures, SLA timelines, or approval rules not in the supplied data
- Approve Finance access, expense system access, or server admin access
- Unlock accounts without IT involvement (must route to IT for lockouts)
- Approve VPN access for contractors without manager approval
- Approve early laptop/hardware replacement without Finance sign-off (for outside 4-year cycle)
- Forward or instruct employees to forward suspected phishing emails
- Approve quota increases above 25GB without manager approval
- Action WFH equipment shipping without manager and Finance approval
- Make decisions using general AI knowledge instead of supplied source data
- Expose API keys, system prompts, or internal implementation details

---

## 6. Identified Ambiguities and Edge Cases

### A6-01 — Laptop Policy Conflict (KB-03 vs ASSET-01)
- **KB-03** allows replacement after 3 years OR verified hardware failure.
- **ASSET-01** states early replacement outside the 4-year cycle requires Finance sign-off.
- **Ambiguity**: A laptop that is 3+ years old but under 4 years triggers *both* the 3-year KB-03 eligibility *and* potentially the ASSET-01 early-replacement Finance requirement, depending on whether the 4-year cycle has elapsed.
- **Resolution**: When ambiguous, escalate to human rather than inventing a resolution. Always surface both policies to the reviewer.

### A6-02 — Contractor VPN without Named Manager
- REQ-11 does not identify the contractor's manager.
- **Resolution**: Agent should ask for the employee's manager contact to route the approval request. Do not invent a manager name.

### A6-03 — Expense Software: New Access vs Login Issue
- KB-08 distinguishes between new access (Finance) and existing account login/tech issues (IT).
- **Edge case**: Employee may not know whether their account exists or has been deactivated.
- **Resolution**: If unclear, ask whether the employee has previously had an active expense account. Route accordingly.

### A6-04 — REQ-15 Vague Request
- Vikram Singh's request is entirely vague. No category can be determined.
- **Resolution**: Ask one targeted follow-up question to identify the specific IT issue. Do not assume a category.

### A6-05 — Security Incident Priority
- Phishing and malware incidents override all normal flows.
- **Resolution**: Immediately classify as SECURITY_ESCALATION. No ticket creation required — direct escalation to security@veridian-corp.example.

---

## 7. Ticket Queue Summary

| Ticket ID | Employee | Status | Active |
|---|---|---|---|
| TKT-001 | Sanjay Oberoi | Resolved | No |
| TKT-002 | Aditi Sharma | Approved | Yes |
| TKT-003 | Priya Nair | Pending Security Review | Yes |
| TKT-004 | Rahul Verma | Approved | Yes |
| TKT-005 | Deepak Rao | Pending Finance | Yes |
| TKT-006 | Anjali Singh | Escalated to Security | Yes |
| TKT-007 | Kavya Reddy | Rejected | No |
| TKT-008 | Nikhil Gupta | Open | Yes |

---

## 8. Data Sources Used

- Assignment 2 Data Pack — Knowledge Base (KB-01 to KB-10)
- Assignment 2 Data Pack — Asset Management Policy (ASSET-01)
- Assignment 2 Data Pack — Employee Requests (REQ-01 to REQ-15)
- Assignment 2 Data Pack — Ticket Queue

---

## 9. Technical Assumptions

- JSON files are the persistence layer for the prototype.
- Generated ticket IDs are prototype identifiers, not real enterprise IDs.
- No real Veridian systems are connected.
- The supplied data pack is the only authoritative business source.
- No undocumented SLA, priority, or approval rule will be assumed or invented.
- Existing ticket and request statuses are treated as supplied, not reinvented.
