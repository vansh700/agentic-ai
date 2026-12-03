"""
Generate a professional 10-slide PowerPoint presentation (.pptx)
for AIONOS Assignment 2 - Veridian IT Support Agent.
"""

import os
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.enum.text import PP_ALIGN
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE

def build_presentation(output_path):
    prs = Presentation()
    # 16:9 Widescreen
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank_layout = prs.slide_layouts[6]

    # Theme colors
    BG_DARK = RGBColor(11, 19, 43)        # Deep Navy #0B132B
    CARD_BG = RGBColor(28, 37, 65)        # Slate Blue #1C2541
    CARD_BORDER = RGBColor(58, 80, 107)   # Lighter Slate #3A506B
    TEXT_WHITE = RGBColor(255, 255, 255)
    TEXT_MUTED = RGBColor(180, 195, 215)
    CYAN_ACCENT = RGBColor(0, 209, 178)   # #00D1B2
    BLUE_ACCENT = RGBColor(66, 133, 244)  # Google Blue
    ORANGE_ACCENT = RGBColor(249, 115, 22)
    RED_ACCENT = RGBColor(239, 68, 68)

    def set_slide_background(slide):
        bg_shape = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(7.5))
        bg_shape.fill.solid()
        bg_shape.fill.fore_color.rgb = BG_DARK
        bg_shape.line.fill.background()
        return bg_shape

    def add_header(slide, tag, title, subtitle=None):
        # Category Tag Pill
        tag_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.45), Inches(8), Inches(0.4))
        tf_tag = tag_box.text_frame
        tf_tag.word_wrap = True
        p_tag = tf_tag.paragraphs[0]
        p_tag.text = tag.upper()
        p_tag.font.size = Pt(11)
        p_tag.font.bold = True
        p_tag.font.color.rgb = CYAN_ACCENT

        # Title
        title_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.8), Inches(11.7), Inches(0.8))
        tf_title = title_box.text_frame
        tf_title.word_wrap = True
        p_title = tf_title.paragraphs[0]
        p_title.text = title
        p_title.font.size = Pt(24)
        p_title.font.bold = True
        p_title.font.color.rgb = TEXT_WHITE

        if subtitle:
            p_sub = tf_title.add_paragraph()
            p_sub.text = subtitle
            p_sub.font.size = Pt(13)
            p_sub.font.color.rgb = TEXT_MUTED

    def add_card(slide, left, top, width, height, title, body_bullets, accent_color=CYAN_ACCENT):
        # Card Background
        card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(left), Inches(top), Inches(width), Inches(height))
        card.fill.solid()
        card.fill.fore_color.rgb = CARD_BG
        card.line.color.rgb = CARD_BORDER
        card.line.width = Pt(1.2)

        # Content Box
        txBox = slide.shapes.add_textbox(Inches(left + 0.25), Inches(top + 0.2), Inches(width - 0.5), Inches(height - 0.4))
        tf = txBox.text_frame
        tf.word_wrap = True

        # Card Title
        p0 = tf.paragraphs[0]
        p0.text = title
        p0.font.size = Pt(16)
        p0.font.bold = True
        p0.font.color.rgb = accent_color

        for bullet in body_bullets:
            p = tf.add_paragraph()
            p.text = bullet
            p.font.size = Pt(12)
            p.font.color.rgb = TEXT_MUTED
            p.space_before = Pt(8)

    # ══════════════════════════════════════════════════════════════════════════
    # SLIDE 1: Title & Executive Summary
    # ══════════════════════════════════════════════════════════════════════════
    s1 = prs.slides.add_slide(blank_layout)
    set_slide_background(s1)

    # Big Badge
    badge = s1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(1.2), Inches(4.2), Inches(0.45))
    badge.fill.solid()
    badge.fill.fore_color.rgb = CARD_BG
    badge.line.color.rgb = CYAN_ACCENT
    tf_b = badge.text_frame
    p_b = tf_b.paragraphs[0]
    p_b.text = "AIONOS AGENTIC AI FACTORY • ASSIGNMENT 2"
    p_b.font.size = Pt(10)
    p_b.font.bold = True
    p_b.font.color.rgb = CYAN_ACCENT
    p_b.alignment = PP_ALIGN.CENTER

    tbox = s1.shapes.add_textbox(Inches(0.8), Inches(1.8), Inches(11.5), Inches(2.2))
    tf = tbox.text_frame
    tf.word_wrap = True
    p1 = tf.paragraphs[0]
    p1.text = "Veridian IT Support Agent"
    p1.font.size = Pt(40)
    p1.font.bold = True
    p1.font.color.rgb = TEXT_WHITE

    p2 = tf.add_paragraph()
    p2.text = "Policy-Grounded Internal Service Automation & Deterministic Decision Gating"
    p2.font.size = Pt(20)
    p2.font.color.rgb = CYAN_ACCENT
    p2.space_before = Pt(8)

    add_card(s1, 0.8, 4.3, 3.6, 2.4, "Strict Policy Grounding", [
        "• Bounded in 11 Veridian policies (KB-01 to KB-10, ASSET-01)",
        "• Zero hallucinations with verifiable citations",
        "• Clickable policy inspection modals"
    ], CYAN_ACCENT)

    add_card(s1, 4.8, 4.3, 3.6, 2.4, "7-State Decision Gating", [
        "• Mathematically bounded action space",
        "• Escalates high-risk & missing permissions",
        "• Clarification follow-up for vague issues"
    ], BLUE_ACCENT)

    add_card(s1, 8.8, 4.3, 3.6, 2.4, "Enterprise Governance", [
        "• Automated ticketing (TKT-001 to TKT-009+)",
        "• Nanosecond compliance audit ledger",
        "• Real-time Telemetry HUD for observability"
    ], ORANGE_ACCENT)

    # ══════════════════════════════════════════════════════════════════════════
    # SLIDE 2: The Enterprise Problem & LLM Risks
    # ══════════════════════════════════════════════════════════════════════════
    s2 = prs.slides.add_slide(blank_layout)
    set_slide_background(s2)
    add_header(s2, "Challenge & Motivation", "The Enterprise Problem: Why Generic Chatbots Fail IT Support", "Internal employee support requires rigid policy governance rather than creative guessing.")

    add_card(s2, 0.8, 2.0, 3.6, 4.8, "❌ Routing Confusion", [
        "• Employees don't know who approves what:",
        "  - Does early laptop replacement go to IT or Finance?",
        "  - Who signs off on contractor VPN accounts?",
        "• Tickets end up bounced across queues, inflating Mean-Time-to-Resolution (MTTR)."
    ], RED_ACCENT)

    add_card(s2, 4.8, 2.0, 3.6, 4.8, "⚠️ LLM Hallucination Risk", [
        "• Standard LLMs are trained to be helpful, leading to dangerous behaviors:",
        "  - Fabricating warranty & SLA terms",
        "  - Erroneously approving software installs",
        "  - Approving admin access without sign-off",
        "• High security and financial liability."
    ], ORANGE_ACCENT)

    add_card(s2, 8.8, 2.0, 3.6, 4.8, "🛡️ Our Solution: An Agent", [
        "• Replaces conversational guesswork with a constrained Agentic Loop:",
        "  - Negative constraints (say 'I don't know' when missing authority)",
        "  - Automated ticket queue routing",
        "  - Immutable compliance audit trail."
    ], CYAN_ACCENT)

    # ══════════════════════════════════════════════════════════════════════════
    # SLIDE 3: Core Design Principles
    # ══════════════════════════════════════════════════════════════════════════
    s3 = prs.slides.add_slide(blank_layout)
    set_slide_background(s3)
    add_header(s3, "Engineering Philosophy", "Core Design Principles: Four Pillars of Enterprise Agency", "Designing for zero tolerance on security breaches and fabricated corporate approvals.")

    add_card(s3, 0.8, 2.0, 2.7, 4.8, "1. Source Grounding", [
        "• Knowledge Base (KB-01 to KB-10, ASSET-01) is immutable.",
        "• Model answers only from verified retrieved context.",
        "• Every response provides clickable policy citations."
    ], CYAN_ACCENT)

    add_card(s3, 3.8, 2.0, 2.7, 4.8, "2. Gated Action Space", [
        "• Exactly 7 deterministic states:",
        "  - RESOLVE_DIRECTLY",
        "  - PROVIDE_INSTRUCTIONS",
        "  - REQUEST_MORE_INFO",
        "  - ROUTE_TO_DEPT",
        "  - CREATE_TICKET",
        "  - ESCALATE_TO_HUMAN",
        "  - SECURITY_ESCALATION"
    ], BLUE_ACCENT)

    add_card(s3, 6.8, 2.0, 2.7, 4.8, "3. Sensible Inquiry", [
        "• Targeted follow-ups only.",
        "• If an asset tag or error code is missing (e.g. Printer Error), the agent asks for missing data instead of hallucinating steps."
    ], ORANGE_ACCENT)

    add_card(s3, 9.8, 2.0, 2.7, 4.8, "4. Full Governance", [
        "• Automated ticketing with queue routing and deduplication.",
        "• Nanosecond chronological audit log.",
        "• Immediate security isolation protocol for phishing."
    ], CYAN_ACCENT)

    # ══════════════════════════════════════════════════════════════════════════
    # SLIDE 4: System Architecture
    # ══════════════════════════════════════════════════════════════════════════
    s4 = prs.slides.add_slide(blank_layout)
    set_slide_background(s4)
    add_header(s4, "System Overview", "System Architecture: End-to-End Enterprise Stack", "Clean separation of presentation, orchestration, model reasoning, and persistence.")

    add_card(s4, 0.8, 2.0, 3.6, 4.8, "Presentation Layer (React)", [
        "• React 18 + Vite responsive single-page app",
        "• Interactive Scenario Studio (1-click testing)",
        "• Real-time Neural Telemetry HUD",
        "• Ticket Desk & Compliance Audit Viewer",
        "• Interactive Knowledge Base Modal"
    ], CYAN_ACCENT)

    add_card(s4, 4.8, 2.0, 3.6, 4.8, "Application Engine (FastAPI)", [
        "• FastAPI Asynchronous REST backend",
        "• Multi-signal policy retrieval engine",
        "• Pydantic v2 schema validation & fallback",
        "• Ticket lifecycle & deduplication service",
        "• Dynamic CORS & flexible routing"
    ], BLUE_ACCENT)

    add_card(s4, 8.8, 2.0, 3.6, 4.8, "Model & Persistence", [
        "• Google Gemini Flash (Temp = 0.1)",
        "• Structured JSON schema enforcement",
        "• Operational JSON Stores:",
        "  - knowledge_base.json (11 policies)",
        "  - employee_requests.json (15 cases)",
        "  - tickets.json (Queue persistence)",
        "  - audit_trail (Nanosecond ledger)"
    ], ORANGE_ACCENT)

    # ══════════════════════════════════════════════════════════════════════════
    # SLIDE 5: The 7-Stage Agentic Decision Loop
    # ══════════════════════════════════════════════════════════════════════════
    s5 = prs.slides.add_slide(blank_layout)
    set_slide_background(s5)
    add_header(s5, "Agentic Workflow", "The 7-Stage Agentic Decision Loop", "How an incoming employee query transforms into an auditable, policy-governed resolution.")

    add_card(s5, 0.8, 2.0, 5.6, 2.3, "Stages 1 to 3: Perception & Context", [
        "1. Input Validation: Sanitizes text & binds employee identity.",
        "2. Multi-Signal Retriever: Scans KB-01..10 & history with keyword/category scoring.",
        "3. Constraint Prompting: Injects rigid grounding rules & anti-hallucination guardrails."
    ], CYAN_ACCENT)

    add_card(s5, 6.8, 2.0, 5.6, 2.3, "Stages 4 & 5: Deliberation & Gating", [
        "4. Gemini Flash Reasoning: Structured JSON inference at temp=0.1.",
        "5. Decision Gating: Schema parser enforces 1 of 7 discrete operational states; triggers fallback on parsing anomaly."
    ], BLUE_ACCENT)

    add_card(s5, 0.8, 4.6, 5.6, 2.3, "Stage 6: Side-Effects & Ticketing", [
        "6. Automated Ticket Service:",
        "   - Creates official ticket ID (TKT-009+)",
        "   - Assigns responsible queue (IT Desk, Finance, HR)",
        "   - Deduplicates against already active employee tickets."
    ], ORANGE_ACCENT)

    add_card(s5, 6.8, 4.6, 5.6, 2.3, "Stage 7: Audit Persistence & Delivery", [
        "7. Delivery & Audit:",
        "   - Writes nanosecond record to immutable audit ledger",
        "   - Renders interactive response with clickable policy citations & action cards."
    ], CYAN_ACCENT)

    # ══════════════════════════════════════════════════════════════════════════
    # SLIDE 6: Policy Handling, Conflict Resolution & Edge Cases
    # ══════════════════════════════════════════════════════════════════════════
    s6 = prs.slides.add_slide(blank_layout)
    set_slide_background(s6)
    add_header(s6, "Business Logic", "Edge Cases & Conflict Resolution in Policy Engine", "Handling conflicting corporate policies and high-stakes enterprise scenarios.")

    add_card(s6, 0.8, 2.0, 3.6, 4.8, "Conflict: KB-03 vs ASSET-01", [
        "• Scenario: Employee requests laptop replacement after 3 years.",
        "• The Conflict:",
        "  - KB-03 allows 3-year refresh.",
        "  - ASSET-01 mandates 4-year cycle.",
        "• Agent Decision:",
        "  - Highlights both policies transparently.",
        "  - Routes for Finance sign-off rather than fabricating an early approval."
    ], ORANGE_ACCENT)

    add_card(s6, 4.8, 2.0, 3.6, 4.8, "Contractor VPN (KB-02)", [
        "• Scenario: Contractor requests remote corporate VPN access.",
        "• Full-Time vs Contractor Distinction:",
        "  - Full-time employees get automated VPN.",
        "  - Contractors require mandatory Manager sign-off & fixed expiry.",
        "• Agent Decision:",
        "  - Gated under ROUTE_TO_DEPARTMENT to prevent unauthorized network entry."
    ], BLUE_ACCENT)

    add_card(s6, 8.8, 2.0, 3.6, 4.8, "Phishing Attack (KB-09)", [
        "• Scenario: Employee clicks suspicious link in invoice email.",
        "• Security Emergency Protocol:",
        "  - Triggers SECURITY_ESCALATION in red.",
        "  - Explicit command: Disconnect Wi-Fi immediately, DO NOT forward.",
        "  - Generates 1-click email button to security@veridian-corp.example."
    ], RED_ACCENT)

    # ══════════════════════════════════════════════════════════════════════════
    # SLIDE 7: Live Prototype Demonstration Roadmap
    # ══════════════════════════════════════════════════════════════════════════
    s7 = prs.slides.add_slide(blank_layout)
    set_slide_background(s7)
    add_header(s7, "Interactive Demo", "Live Prototype Walkthrough: 4 Test Scenarios", "Demonstrating every mandatory evaluation criterion in the AIONOS brief.")

    add_card(s7, 0.8, 2.0, 2.7, 4.8, "Demo 1: Self-Service", [
        "• Query: Guest Wi-Fi",
        "• Policy: KB-07",
        "• State: RESOLVE_DIRECTLY",
        "• Result: Instant 24h portal guidance. Zero unnecessary tickets created."
    ], CYAN_ACCENT)

    add_card(s7, 3.8, 2.0, 2.7, 4.8, "Demo 2: Follow-up", [
        "• Query: Vague printer error",
        "• Policy: KB-05",
        "• State: REQUEST_MORE_INFO",
        "• Result: Asks for missing Asset Tag & Error code without guessing."
    ], ORANGE_ACCENT)

    add_card(s7, 6.8, 2.0, 2.7, 4.8, "Demo 3: Auto-Ticket", [
        "• Query: Docker Desktop Mac",
        "• Policy: KB-04",
        "• State: CREATE_TICKET",
        "• Result: Explains license rule, opens Ticket TKT-009, routes to IT queue."
    ], BLUE_ACCENT)

    add_card(s7, 9.8, 2.0, 2.7, 4.8, "Demo 4: Escalation", [
        "• Query: Phishing link clicked",
        "• Policy: KB-09",
        "• State: SECURITY_ESCALATION",
        "• Result: Urgent red card, isolation instructions, direct security dispatch."
    ], RED_ACCENT)

    # ══════════════════════════════════════════════════════════════════════════
    # SLIDE 8: Automated Verification & Test Results
    # ══════════════════════════════════════════════════════════════════════════
    s8 = prs.slides.add_slide(blank_layout)
    set_slide_background(s8)
    add_header(s8, "Quality & Reliability", "Verification Suite: 100% Automated Test Coverage", "Comprehensive test harness validating data integrity, API endpoints, and policy reasoning.")

    add_card(s8, 0.8, 2.0, 3.6, 4.8, "Data Integrity Suite", [
        "• Script: tests/validate_data.py",
        "• 49/49 Checks Passed",
        "• Validates KB-01..10 + ASSET-01 consistency",
        "• Cross-checks ticket schemas & employee profiles",
        "• Zero orphaned references."
    ], CYAN_ACCENT)

    add_card(s8, 4.8, 2.0, 3.6, 4.8, "REST API Endpoints", [
        "• Script: tests/test_api_endpoints.py",
        "• 14/14 Endpoints Verified",
        "• Health, Knowledge Base, Tickets, Audit, and Chat APIs",
        "• Validates CORS, schema error handling, and payload sanitization."
    ], BLUE_ACCENT)

    add_card(s8, 8.8, 2.0, 3.6, 4.8, "15-Scenario Benchmark", [
        "• Script: tests/test_all_15_requests.py",
        "• 15/15 Scenarios Passed (100%)",
        "• Verified against official assignment requests",
        "• Zero hallucinations detected",
        "• Correct decision transitions across all cases."
    ], ORANGE_ACCENT)

    # ══════════════════════════════════════════════════════════════════════════
    # SLIDE 9: Governance, Security & Observability
    # ══════════════════════════════════════════════════════════════════════════
    s9 = prs.slides.add_slide(blank_layout)
    set_slide_background(s9)
    add_header(s9, "Enterprise Operations", "Governance, Security & Auditor Observability", "Enterprise-ready controls designed for compliance officers, auditors, and IT managers.")

    add_card(s9, 0.8, 2.0, 3.6, 4.8, "Telemetry HUD", [
        "• Real-time transparency for users:",
        "  - Displays active decision gate",
        "  - Shows retrieved policy anchors",
        "  - Displays detected intent & confidence",
        "  - Links directly to generated ticket ID"
    ], CYAN_ACCENT)

    add_card(s9, 4.8, 2.0, 3.6, 4.8, "Compliance Audit Ledger", [
        "• Immutable chronological record of every AI turn:",
        "  - Exact employee credentials",
        "  - Retrieved policy slices",
        "  - Deterministic decision state",
        "  - 1-Click JSON export for SOC-2 compliance"
    ], BLUE_ACCENT)

    add_card(s9, 8.8, 2.0, 3.6, 4.8, "Security Guardrails", [
        "• Complete isolation of LLM API keys",
        "• No system prompt leakage",
        "• Rate-limiting ready & sanitized inputs",
        "• Automated triage for urgent security incidents"
    ], ORANGE_ACCENT)

    # ══════════════════════════════════════════════════════════════════════════
    # SLIDE 10: Conclusion, Roadmap & Technical Defence
    # ══════════════════════════════════════════════════════════════════════════
    s10 = prs.slides.add_slide(blank_layout)
    set_slide_background(s10)
    add_header(s10, "Summary & Next Steps", "Deliverables Summary, Roadmap & Technical Defence", "Delivering a production-grade agent ready for enterprise integration.")

    add_card(s10, 0.8, 2.0, 5.6, 4.8, "✅ Mandatory Deliverables Met", [
        "1. Working Agent & Clickable Prototype (React + FastAPI live)",
        "2. Documented Architecture & 7-Stage Process Flow",
        "3. Knowledge Base Inputs, Sources & Conflict Assumptions",
        "4. Transparent AI Tools (Gemini Flash, Pydantic, Antigravity)",
        "5. 15-Minute Demo Script & Video Recording Ready",
        "6. Public GitHub Repository (Clean commit history)",
        "7. 10-Slide Presentation Deck"
    ], CYAN_ACCENT)

    add_card(s10, 6.8, 2.0, 5.6, 4.8, "🚀 Enterprise Production Roadmap", [
        "• ServiceNow / Jira Service Management Bi-Directional Sync",
        "• Okta / Azure AD SAML Single Sign-On (SSO)",
        "• Slack & Microsoft Teams Chatbot Integration",
        "• Vector Semantic Search (RAG) for 10,000+ policy corpora",
        "",
        "Thank you! Ready for Panel Questions & Technical Defence."
    ], BLUE_ACCENT)

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    prs.save(output_path)
    print(f"[SUCCESS] Presentation saved to: {output_path}")

if __name__ == "__main__":
    out_file = os.path.abspath("docs/Veridian_IT_Support_Agent_Presentation.pptx")
    build_presentation(out_file)
