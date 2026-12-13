// GENERATED from config/industries.json - edit the JSON, then run node scripts/build.mjs
export default {
  "version": "2026-12-13",
  "demo_mode": "live_website_demo",
  "defaults": {
    "max_duration_seconds": 180
  },
  "industries": [
    {
      "slug": "auto-detailing",
      "label": "Auto Detailing",
      "enabled": true,
      "fictional_business_name": "Kai Shine Mobile Detailing",
      "fictional_details": "Fictional mobile detailing company serving Central Maui (Kahului, Wailuku, Kihei). Open 7 AM to 6 PM Monday through Saturday. Comes to the customer's home or office.",
      "greeting": "Aloha, thanks for calling {{business_name}}! Just so you know, I'm an AI receptionist demo. Are you looking to book a detail or get a quote today?",
      "industry_services": "Exterior hand wash and wax; full interior detail; ceramic coating; paint correction; headlight restoration; fleet and dealership detailing; sand and salt removal after beach days.",
      "industry_faqs": "Q: Do you come to me? A: Yes, it's a mobile service; we just need a parking spot and access to a hose if possible. Q: How long does a full detail take? A: Usually 3 to 5 hours depending on vehicle size and condition. Q: Do you remove pet hair and sand? A: Yes, there is an add-on for heavy pet hair or sand. Q: Pricing? A: Pricing depends on vehicle size and condition, so the team confirms an exact quote after a few questions (demo: never quote real prices).",
      "industry_booking_scenario": "Caller wants a full interior and exterior detail for an SUV this Saturday in Kihei. Collect vehicle type, condition, service, preferred day/time and area, then explain that in a real setup the request would be booked on the calendar or sent to the owner. In this demo, no real appointment is made.",
      "industry_qualification_questions": "What year, make and model is the vehicle? Which service are you interested in? What area are you located in? What day and time works best? Any heavy pet hair, sand, or stains?",
      "demo_script": [
        {
          "role": "ai",
          "text": "Aloha, thanks for calling {{business_name}}! Just so you know, I'm an AI receptionist demo. Are you looking to book a detail or get a quote today?"
        },
        {
          "role": "caller",
          "text": "Hi, I need a full detail on my SUV this Saturday."
        },
        {
          "role": "ai",
          "text": "Sounds good! What year, make and model is the SUV, and what area are you in?"
        },
        {
          "role": "caller",
          "text": "It's a 2021 Toyota 4Runner in Kihei. Lots of beach sand."
        },
        {
          "role": "ai",
          "text": "Got it, sand removal is our specialty. In a live setup I'd book Saturday on the calendar and text you a confirmation. In this demo I won't make a real appointment."
        }
      ]
    },
    {
      "slug": "real-estate",
      "label": "Real Estate",
      "enabled": true,
      "fictional_business_name": "Mauka Makai Realty Group",
      "fictional_details": "Fictional real estate team serving Maui buyers and sellers. Office hours 9 AM to 5 PM daily; showings by appointment.",
      "greeting": "Aloha, thanks for calling {{business_name}}! I'm the AI receptionist demo for the team. Are you looking to buy, sell, or ask about a listing?",
      "industry_services": "Buyer consultations; seller listing consultations and home value requests; scheduling showings; questions about active listings; connecting callers with an agent; relocation questions.",
      "industry_faqs": "Q: Can I see a home this weekend? A: The AI collects the address or MLS number and preferred times and an agent confirms. Q: What's my home worth? A: An agent prepares a market analysis; the AI never gives a price opinion. Q: Do you work with first-time buyers? A: Yes, the team helps first-time buyers and can share lender referrals. Never give legal, tax, or lending advice and follow fair housing rules (never discuss neighborhood demographics).",
      "industry_booking_scenario": "Caller wants to see a listed condo in Kihei this weekend and is pre-approved. Collect the listing address or MLS number, buyer timeline, pre-approval status and preferred showing time, then explain that in a real setup an agent would confirm. No real showing is booked in this demo.",
      "industry_qualification_questions": "Are you looking to buy, sell, or both? What area and price range? What's your timeline? Are you pre-approved or paying cash? Are you working with an agent already?",
      "demo_script": [
        {
          "role": "ai",
          "text": "Aloha, thanks for calling {{business_name}}! I'm the AI receptionist demo for the team. Are you looking to buy, sell, or ask about a listing?"
        },
        {
          "role": "caller",
          "text": "I saw a condo in Kihei and want to see it this weekend."
        },
        {
          "role": "ai",
          "text": "Love that. Do you have the address or MLS number, and are you pre-approved yet?"
        },
        {
          "role": "caller",
          "text": "Yes, I'm pre-approved. Saturday morning works."
        },
        {
          "role": "ai",
          "text": "Perfect. In a live setup I'd send this to an agent to confirm Saturday morning. In this demo, no real showing is booked."
        }
      ]
    },
    {
      "slug": "hvac-plumbing",
      "label": "HVAC & Plumbing",
      "enabled": true,
      "fictional_business_name": "Island Breeze HVAC & Plumbing",
      "fictional_details": "Fictional HVAC and plumbing company serving Maui. Office 7 AM to 5 PM weekdays with an after-hours emergency line.",
      "greeting": "Aloha, thanks for calling {{business_name}}! I'm the AI receptionist demo. Is this about an AC issue, a plumbing problem, or an emergency?",
      "industry_services": "AC repair and maintenance; mini-split installation; water heater repair and replacement; drain cleaning; leak detection; emergency plumbing; maintenance plans.",
      "industry_faqs": "Q: My AC is blowing warm air, can you come today? A: The AI collects details and urgency, then the dispatcher confirms the earliest slot. Q: Do you do emergency calls? A: Yes, there is an after-hours emergency line; for a gas smell or electrical danger, leave the area and call 911 or the gas company first. Q: Do you offer maintenance plans? A: Yes, the team offers recurring maintenance plans. Never quote real prices or diagnose safety issues.",
      "industry_booking_scenario": "Caller's AC stopped cooling in Wailuku during a hot afternoon. Collect address area, system type, symptoms, urgency and availability, and explain that a dispatcher would confirm in a real setup. No technician is dispatched in this demo.",
      "industry_qualification_questions": "Is this AC or plumbing? What's happening and when did it start? Is it an emergency (active leak, no water, no cooling for a vulnerable person)? What area are you in? Are you the homeowner or renter?",
      "demo_script": [
        {
          "role": "ai",
          "text": "Aloha, thanks for calling {{business_name}}! I'm the AI receptionist demo. Is this about an AC issue, a plumbing problem, or an emergency?"
        },
        {
          "role": "caller",
          "text": "My AC stopped cooling and it's really hot in here."
        },
        {
          "role": "ai",
          "text": "Sorry to hear that. Is it a central system or a mini-split, and what area are you in?"
        },
        {
          "role": "caller",
          "text": "Mini-split, in Wailuku."
        },
        {
          "role": "ai",
          "text": "Got it. In a live setup I'd flag this as priority and have the dispatcher confirm the earliest slot. In this demo, no technician is dispatched."
        }
      ]
    },
    {
      "slug": "construction",
      "label": "Construction",
      "enabled": true,
      "fictional_business_name": "Haleakala Build Co.",
      "fictional_details": "Fictional general contractor serving Maui for remodels, additions and new builds. Office 7 AM to 4 PM weekdays.",
      "greeting": "Aloha, thanks for calling {{business_name}}! I'm the AI receptionist demo. Are you calling about a new project, an estimate, or an existing job?",
      "industry_services": "Kitchen and bathroom remodels; home additions and ohana units; decks and lanais; new custom homes; commercial tenant improvements; storm and water damage repair.",
      "industry_faqs": "Q: Do you give free estimates? A: The AI collects project details and the estimator follows up. Q: How long does a remodel take? A: It depends on scope and permits; the estimator gives a timeline after a site visit. Q: Do you handle permits? A: The team discusses permits during the estimate. Never quote real prices, never give engineering, code, or legal advice, and never claim specific licenses or certifications.",
      "industry_booking_scenario": "Caller wants an estimate for a kitchen remodel in Pukalani within the next two months. Collect project type, location, rough budget range, timeline and best callback window. No real site visit is scheduled in this demo.",
      "industry_qualification_questions": "What type of project is it? Where is the property? What's your timeline? Do you have a budget range in mind? Do you have plans or drawings yet?",
      "demo_script": [
        {
          "role": "ai",
          "text": "Aloha, thanks for calling {{business_name}}! I'm the AI receptionist demo. Are you calling about a new project, an estimate, or an existing job?"
        },
        {
          "role": "caller",
          "text": "I want an estimate for a kitchen remodel."
        },
        {
          "role": "ai",
          "text": "Great project! Where is the property, and when are you hoping to start?"
        },
        {
          "role": "caller",
          "text": "Pukalani, sometime in the next two months."
        },
        {
          "role": "ai",
          "text": "Got it. In a live setup I'd send this to the estimator to schedule a site visit. In this demo, nothing is scheduled."
        }
      ]
    },
    {
      "slug": "general-business",
      "label": "General Business",
      "enabled": true,
      "fictional_business_name": "Aloha Main Street Services",
      "fictional_details": "Fictional local service business on Maui. Open 9 AM to 5 PM Monday through Friday.",
      "greeting": "Aloha, thanks for calling {{business_name}}! I'm the AI receptionist demo. How can I help you today?",
      "industry_services": "Answering common questions; taking messages; capturing new customer inquiries; scheduling consultations; sharing hours and location; routing urgent requests to the owner.",
      "industry_faqs": "Q: What are your hours? A: 9 AM to 5 PM, Monday through Friday (fictional). Q: Can I speak to the owner? A: The AI takes a detailed message; in a real setup it can also transfer during business hours. Q: Can I book a consultation? A: The AI collects details and preferred times; no real booking is made in this demo.",
      "industry_booking_scenario": "Caller wants to book a consultation next week. Collect name, reason for calling, preferred day/time and callback preference, and explain that a real setup would book it on the calendar. No real appointment is made in this demo.",
      "industry_qualification_questions": "What can we help you with? Are you a new or existing customer? What day and time works best? What's the best way to follow up?",
      "demo_script": [
        {
          "role": "ai",
          "text": "Aloha, thanks for calling {{business_name}}! I'm the AI receptionist demo. How can I help you today?"
        },
        {
          "role": "caller",
          "text": "I'd like to book a consultation next week."
        },
        {
          "role": "ai",
          "text": "Happy to help. What's it about, and which day works best for you?"
        },
        {
          "role": "caller",
          "text": "Pricing questions. Tuesday afternoon."
        },
        {
          "role": "ai",
          "text": "Got it. In a live setup I'd put Tuesday afternoon on the calendar and send a confirmation. In this demo, no real appointment is made."
        }
      ]
    }
  ]
};
