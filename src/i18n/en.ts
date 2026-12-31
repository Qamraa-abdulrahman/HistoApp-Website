/** Every visible or spoken string on the English site. `ar.ts` must have the same shape.
 *  Articles and news are in src/content/posts. */
export const en = {
  meta: {
    home: {
      title: 'HistoApp | Digital Pathology Workflow Platform',
      description: 'HistoApp connects case registration, digitization, review, reporting, and archiving into a single environment built for hospitals and pathology laboratories.',
    },
    ai: {
      title: 'HistoApp AI',
      description: 'HistoApp AI brings image analysis into the digital pathology workflow, helping pathologists examine slides, identify key regions, quantify findings, and review results.',
    },
    about: {
      title: 'Who We Are',
      description: 'HistoApp is a Saudi digital pathology company established in 2021, building technology around the complete pathology case journey.',
    },
    articles: {
      title: 'Articles & News',
      description: 'Explore practical articles on digital pathology, laboratory workflows, AI-assisted analysis, and the latest updates from HistoApp.',
    },
    contact: {
      title: 'Contact Us',
      titleAlternative: 'Contact Us (Alternative)',
      description: 'Complete the form and the HistoApp team will contact you to discuss your request.',
    },
    notFound: { title: 'Page Not Found', description: 'The page you are looking for does not exist.' },
  },

  common: {
    skip: 'Skip to content',
    requestDemo: 'Request a Demo',
    tags: { article: 'ARTICLES', news: 'NEWS' },
  },

  nav: {
    label: 'Main',
    menu: 'Menu',
    logo: 'HistoApp home',
    home: 'Home',
    platform: 'Platform',
    workflow: 'Workflow',
    ai: 'AI',
    articles: 'Articles & News',
    about: 'Who We Are',
    contact: 'Contact Us',
    demo: 'Request Demo',
    /** Name of the other language, written in that language. */
    switchTo: 'العربية',
  },

  footer: {
    label: 'Footer',
    about: 'HistoApp is a Saudi digital pathology company building connected technology around real pathology workflows.',
    company: 'company',
    explore: 'EXPLORE',
    start: 'GET STARTED',
    contact: 'Contact',
    ai: 'HistoApp AI',
    copyright: 'Copyright © 2026 HistoApp All rights reserved',
  },

  home: {
    hero: {
      title: 'The Complete Pathology Workflow, in One Digital Platform',
      lead: 'HistoApp connects case registration, digitization, review, reporting, and archiving into a single environment built for hospitals and pathology laboratories.',
      workflow: 'Explore the Workflow',
    },
    intro: {
      title: 'Building Trust Through Better Pathology Workflows',
      lead: ['Saudi-built digital end-to-end pathology workflow platform', 'Designed for hospitals & laboratories'],
      tags: ['Digital Pathology', 'Slide Management', 'AI-Ready Workflow', 'Telepathology', 'Structured Reporting', 'Remote Collaboration'],
      stats: [
        { value: '15,000+', label: 'Digital Slides' },
        { value: '5,000+', label: 'Cases' },
        { value: '0%', label: 'Matching Errors' },
      ],
    },
    features: {
      eyebrow: 'Platform Features',
      title: 'Smarter Tools for Digital Pathology',
      lead: 'HistoApp brings digital slides, case management, and reporting together, helping pathology teams work more efficiently and collaborate from anywhere.',
      items: ['Manage cases and digital slides in one place.', 'Review slides and collaborate remotely.', 'Create consistent, structured pathology reports.'],
      videoLabel: 'HistoApp journey: pathology process flowchart',
      play: 'Play the HistoApp video',
      pause: 'Pause the HistoApp video',
      expand: 'Open the HistoApp video with sound',
      close: 'Close the video',
    },
    workflow: {
      eyebrow: 'HOW IT WORKS',
      title: 'From Specimen Registration to Digital Archive',
      lead: 'A connected six-step workflow that keeps every case visible and traceable from intake to completion.',
      steps: [
        { title: 'Register & Track', text: 'Create the case and generate a unique QR code that follows the specimen and its related materials throughout every workflow stage.' },
        { title: 'Prepare & Process', text: 'Track grossing, tissue processing, embedding, sectioning, staining, and slide preparation.' },
        { title: 'Scan & Match', text: 'Digitize prepared slides & automatically match each whole-slide image to the correct case.' },
        { title: 'Review & Collaborate', text: 'Run supported AI-assisted analysis, review digital slides and quantitative findings, add annotations, and collaborate with other pathologists when needed.' },
        { title: 'Submit the Report', text: 'Complete and submit the pathology report using structured or customizable templates.' },
        { title: 'Archive & Retrieve', text: 'Store completed cases, slides, reports, and related records for fast future retrieval.' },
      ],
      previous: 'Previous step',
      next: 'Next step',
      pause: 'Pause autoplay',
      play: 'Play autoplay',
    },
    capabilities: {
      eyebrow: 'Platform Capabilities',
      title: 'One Platform for Essential Pathology Operations',
      lead: 'HistoApp brings workflow management, digital slides, collaboration, reporting, AI access, and operational oversight into one connected environment.',
      items: [
        {
          title: 'Pathology Workflow Management',
          text: 'Manage cases, specimens, blocks, slides, and laboratory stages through one traceable workflow.',
          items: ['Case registration', 'QR-based specimen tracking', 'Case Log', 'Worklist distribution', 'Notifications', 'Turnaround-time visibility'],
        },
        {
          title: 'Digital Slide Management',
          text: 'Store, review, organize, annotate, and retrieve digital pathology images from one central environment.',
          items: ['Whole-slide image viewer', 'Pan and zoom', 'Slide comparison', 'Image annotations', 'Tracking history', 'Digital archiving and retrieval'],
        },
        {
          title: 'Reporting',
          text: 'Create structured and customizable pathology reports directly within the case workflow.',
          items: ['Custom report templates', 'Structured fields', 'Image inclusion', 'Electronic signature', 'Submit the report', 'Pre-built CAP templates'],
        },
        {
          title: 'Telepathology & Collaboration',
          text: 'Enable authorized pathologists and specialists to securely review, share, and discuss cases across locations.',
          items: ['Remote case review', 'Secure case sharing', 'Second opinions', 'Specialist assignment', 'Comments and consultations', 'Multi-location access'],
        },
        {
          title: 'AI-Ready Environment',
          text: 'Access supported AI tools and algorithms directly within the HistoApp digital pathology workflow.',
          items: ['Supported AI applications', 'AI access within the slide viewer', 'Image analysis outputs', 'Region-based analysis', 'Pathologist review and control', 'Connected AI workflows'],
        },
        {
          title: 'Dashboards & Oversight',
          text: 'Give laboratory managers visibility into workload, workflow progress, timing, and operational performance.',
          items: ['Case status dashboards', 'Workload organization', 'Workflow monitoring', 'Stage-time tracking', 'Turnaround-time monitoring', 'Delayed-case visibility', 'Operational metrics'],
        },
      ],
    },
    network: {
      eyebrow: 'Our Network',
      title: 'Building Digital Pathology Through Collaboration',
      lead: 'We work with healthcare organizations, technology partners, and industry stakeholders to support the advancement of digital pathology.',
      pause: 'Pause logo animation',
    },
    audiences: {
      title: 'Who HistoApp Supports',
      items: [
        { title: 'Hospitals & Healthcare Networks', text: 'Coordinate pathology services across sites, departments, laboratories, and authorized specialists.' },
        { title: 'Pathology Laboratories', text: 'Manage a connected and traceable workflow from specimen intake to report submission.' },
        { title: 'Pathologists', text: 'Review digital slides, annotate findings, collaborate with specialists, and complete reports in one workspace.' },
        { title: 'Laboratory Managers', text: 'Organize workload, monitor workflow progress and turnaround time, and identify delayed cases or operational bottlenecks.' },
        { title: 'Research Teams', text: 'Access organized digital slides and case data for approved research and analysis activities.' },
      ],
    },
    aiAccess: {
      eyebrow: 'AI Within HistoApp',
      title: 'Access AI Tools Within Your Workflow',
      text: [
        'Supported AI applications can be accessed through HistoApp, allowing pathologists to review AI-generated outputs alongside digital slides and case information.',
        'AI supports the pathologist’s workflow and does not replace professional judgment.',
      ],
      link: 'Explore HistoApp AI',
      imageAlt: 'HistoApp slide viewer showing AI-detected cells outlined on a digital slide, next to a results panel',
    },
    // "Veiw All" is spelled this way in the approved Figma frame.
    news: { title: 'Articles & News', all: 'Veiw All', more: 'Read More' },
    connect: {
      eyebrow: 'Designed to Connect',
      title: 'Connect With Your Existing Laboratory Environment',
      lead: 'HistoApp is designed to connect with supported laboratory systems, devices, and AI applications based on each organization’s technical environment.',
      items: ['LIS / HIS', 'Any Digital Slide Scanner', 'Cassette Printers', 'Slide Printers', 'AI Applications'],
    },
    /** Published on https://histo-app.com/. Both people are listed there with the same quote. */
    testimonials: {
      title: 'What Pathology Professionals Say',
      label: 'Testimonials',
      previous: 'Previous testimonial',
      next: 'Next testimonial',
      pause: 'Pause testimonials',
      play: 'Play testimonials',
      slide: (n: number, total: number) => `Testimonial ${n} of ${total}`,
      items: [
        {
          quote: '“Histo Solution has the capabilities to upload, view and annotate the images produced from the scanners. Zooming and panning is really fast, even when the images are physically stored on a server in the USA and I’m viewing the images from a workstation in Saudi Arabia.”',
          name: 'Dr. Mohamed Gamal',
          role: 'Medical Director, Al Madinah Health Cluster',
        },
        {
          quote: '“Histo Solution has the capabilities to upload, view and annotate the images produced from the scanners. Zooming and panning is really fast, even when the images are physically stored on a server in the USA and I’m viewing the images from a workstation in Saudi Arabia.”',
          name: 'Dr. Mohamed Eshra',
          role: 'Medical Director, Al Madinah Health Cluster',
        },
      ],
    },
    cta: { title: 'See HistoApp in your workflow', lead: 'Talk to our team and explore how HistoApp could fit within your pathology workflow.' },
  },

  ai: {
    hero: {
      title: 'Analyze Digital Slides with HistoApp AI',
      lead: 'HistoApp AI brings image analysis into the digital pathology workflow, helping pathologists examine slides, identify key regions, quantify findings, and review results from the same case environment.',
    },
    supported: {
      eyebrow: 'Supported Analysis',
      title: 'Image Analysis Built Around Pathology Slides',
      items: [
        { title: 'Cell and Nuclei Analysis', text: 'Detect, segment, and quantify cells and nuclei within selected slide regions.' },
        { title: 'Cell Structure Analysis', text: 'Analyze positive cells, cell membranes, nuclei, and cytoplasm.' },
        { title: 'Tissue and Tumor Analysis', text: 'Identify tissue and tumor regions within supported histopathology and IHC slides.' },
        { title: 'Biomarker Analysis', text: 'Support quantitative analysis for selected biomarkers, including: ER, PR, Ki-67, HER2' },
      ],
    },
    steps: {
      eyebrow: 'Simple Analysis Workflow',
      title: 'From Digital Slide to Reviewed Results',
      items: [
        { title: 'Open the Slide', text: 'Open the digitized slide after it has been linked to its case in HistoApp.' },
        { title: 'Annotate ROI', text: 'Choose the appropriate analysis and select the full slide or a specific region of interest.' },
        { title: 'Run the Analysis', text: 'Launch the analysis directly through the HistoApp slide environment.' },
        { title: 'Review the Results', text: 'View detected cells, segmented regions, classifications, and quantitative findings alongside the slide.' },
      ],
    },
    results: {
      eyebrow: 'Results in Context',
      title: 'Review Findings Alongside the Digital Slide',
      lead: 'HistoApp displays AI-assisted analysis within the digital slide workflow, allowing pathologists to review the original tissue and the analysis results together.',
      listTitle: 'Results May Include',
      items: ['Cell and nuclei markings', 'Segmented tissue regions', 'Highlighted tumor regions', 'Cell classifications', 'Counts and quantitative measurements', 'Biomarker analysis results'],
      imageAlt: 'HistoApp results panel listing detections, area, and perimeter beside a slide with outlined cells',
    },
    cta: {
      eyebrow: 'Clinical Review',
      title: 'AI Supports the Analysis. The Pathologist Reviews the Findings.',
      lead: 'HistoApp AI supports image analysis within the pathology workflow. The pathologist reviews and interprets the findings before using them as part of the case assessment and reporting process.',
    },
  },

  about: {
    hero: {
      title: 'Building Connected Digital Pathology From Saudi Arabia',
      lead: 'HistoApp is a Saudi digital pathology company established in 2021. We combine software-development expertise with an understanding of pathology workflows to build technology around the complete case journey.',
      platform: 'Explore the Platform',
    },
    story: {
      eyebrow: 'Our Story',
      title: 'Built Around How Pathology Really Works',
      lead: [
        'Pathology cases move across multiple stages, teams, devices, and systems. When these parts operate separately, managing the complete case journey becomes more complex.',
        'HistoApp was established to help connect the physical and digital sides of pathology — bringing laboratory workflows, digital slides, teams, reports, and case information into a more organized environment.',
      ],
    },
    direction: {
      eyebrow: 'Our Direction',
      title: 'Advancing Digital Pathology Through Practical Technology',
      items: [
        { title: 'Vision', text: 'To contribute to the advancement of digital pathology from Saudi Arabia and support its continued development across the region.' },
        { title: 'Mission', text: 'To build connected digital pathology technology around real laboratory workflows, helping healthcare organizations organize cases, connect teams, and develop scalable digital capabilities.' },
      ],
    },
    approach: {
      eyebrow: 'OUR APPROACH',
      title: 'Designed Around Real Pathology Workflows',
      lead: 'We begin with how pathology teams work across specimens, slides, cases, systems, and reports  then design technology that connects these activities within one organized environment.',
      items: [
        { title: 'Understand the Workflow', text: 'Built around the way specimens, slides, cases, and reports move through the laboratory.' },
        { title: 'Connect Physical and Digital Operations', text: 'Links laboratory activities with the digital case and slide environment.' },
        { title: 'Support Existing Environments', text: 'Designed to work with supported laboratory systems, devices, and slide scanners from different manufacturers.' },
        { title: 'Keep Medical Teams at the Center', text: 'Technology supports the workflow while review and decision-making remain with qualified pathology teams.' },
      ],
    },
    cta: {
      eyebrow: 'BUILT IN SAUDI ARABIA',
      title: 'Local Understanding. Regional Ambition.',
      lead: [
        'HistoApp was established in Saudi Arabia with an understanding of regional healthcare environments and pathology laboratory operations.',
        'We aim to support healthcare organizations as they build more connected and scalable digital pathology capabilities.',
      ],
    },
  },

  articles: {
    title: 'Digital Pathology Insights and HistoApp Updates',
    lead: 'Explore practical articles on digital pathology, laboratory workflows, AI-assisted analysis, and the latest updates from HistoApp.',
    section: 'Posts',
    filterLabel: 'Filter posts',
    filters: { all: 'All', article: 'Articles', news: 'News' },
    read: 'Read Post',
    more: 'View More',
    empty: 'No articles yet.',
    /** {shown} and {total} are filled in by the page script. */
    shown: '{shown} of {total} posts shown',
    readTime: (minutes: number) => `${minutes} min read`,
    related: 'Read More About',
    source: 'Read the original on histo-app.com',
  },

  contact: {
    title: 'How Can We Help?',
    lead: 'Complete the form and the HistoApp team will contact you to discuss your request.',
    imageAlt: 'Pathologist reviewing digital slides in HistoApp on two monitors',
    fields: {
      fullName: 'Enter your full name',
      phoneLong: 'Enter your mobile number',
      emailLong: 'Enter your email address',
      firstName: 'first name',
      lastName: 'Last name',
      phone: 'mobile number',
      email: 'email address',
      role: 'Your Role',
      city: 'Select your city',
      message: 'Tell us briefly about your request or what you would like to explore.',
    },
    /** Options from the Figma "Form" component set (438:5900). The English text is what is submitted. */
    roles: ['Pathologist', 'Laboratory Technician', 'Laboratory Manager', 'Hospital Representative', 'IT or Digital Transformation', 'Other'],
    /** Figma defines the field but no options. Provisional list, please confirm. */
    cities: ['Riyadh', 'Jeddah', 'Makkah', 'Madinah', 'Dammam', 'Khobar', 'Tabuk', 'Abha', 'Buraydah', 'Hail', 'Jazan', 'Najran', 'Other'],
    submit: 'Submit Request',
    /** Read by src/scripts/contact-form.ts. */
    messages: {
      phoneEmpty: 'Enter your mobile number.',
      phoneInvalid: 'Enter a valid Saudi mobile number, for example 5X XXX XXXX.',
      emailEmpty: 'Enter your email address.',
      emailInvalid: 'Enter a valid email address, for example name@example.com.',
      role: 'Select your role.',
      city: 'Select your city.',
      message: 'Tell us about your request.',
      firstName: 'Enter your first name.',
      lastName: 'Enter your last name.',
      name: 'Enter your full name.',
      unavailable: 'Your request was not sent. Online requests are not available yet. Please email us at',
      success: 'Your request was sent. The HistoApp team will contact you to discuss it.',
      failure: 'Your request was not sent. Try again, or email us at',
    },
    locations: {
      title: 'Our Locations',
      map: 'Open the HistoApp office in Google Maps (opens in a new tab)',
      city: 'Riyadh, Kingdom of Saudi Arabia',
      address: 'Delmar Center Building, 1st Floor, Office No. 26, 3571 Imam Saud bin Abdulaziz bin Mohammed Road, Al Malaz (King Fahd District), Riyadh 12274-8514, Saudi Arabia.',
      email: 'Email:',
      phone: 'Phone:',
      time: 'Time:',
      hours: 'Sun - Thu: 8:00 AM - 6:00 PM',
      weekend: 'Fri & Sat: Closed',
    },
  },

  notFound: {
    title: 'OOOPS ! PAGE NOT FOUND',
    text: ['Sorry the page you are looking for does not exist, if you think', 'something is broken, report a problem'],
    home: 'Back To Home',
  },
};

export type Dictionary = typeof en;
