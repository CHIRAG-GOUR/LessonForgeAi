/**
 * IB curriculum map — subject-guide structure only, no published guide text.
 *
 * DRAFTED BY MODEL, NOT YET VERIFIED.
 * Every guide carries `verified: false`. Until someone checks it against the published subject
 * guide, the resolver uses it to steer concepts and vocabulary but never cites it as fact.
 *
 * Regenerate with: node scripts/build-ib-map.mjs
 * Generated: 2026-08-26
 */

import type { IbSubjectGuide } from './types';

export const IB_GUIDES: IbSubjectGuide[] = [
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 4: Sciences",
    "subject": "Biology",
    "level": "HL",
    "units": [
      {
        "title": "Cell Biology",
        "assessmentCriteria": [
          "Knowing and understanding",
          "Inquiring and designing",
          "Processing and evaluating"
        ],
        "atlSkills": [
          "Thinking skills",
          "Communication skills",
          "Self-management skills"
        ],
        "commandTerms": [
          "Outline",
          "Describe",
          "Explain",
          "Compare",
          "Distinguish",
          "Analyse"
        ],
        "number": 1,
        "topics": [
          "Cell theory",
          "Prokaryotes",
          "Eukaryotes",
          "Membranes",
          "Transport",
          "Origin of cells",
          "Cell division"
        ]
      },
      {
        "title": "Molecular Biology",
        "assessmentCriteria": [
          "Knowing and understanding",
          "Inquiring and designing",
          "Processing and evaluating"
        ],
        "atlSkills": [
          "Research skills",
          "Thinking skills",
          "Communication skills"
        ],
        "commandTerms": [
          "State",
          "Outline",
          "Describe",
          "Explain",
          "Analyse",
          "Evaluate"
        ],
        "number": 2,
        "topics": [
          "Water",
          "Carbohydrates",
          "Lipids",
          "Proteins",
          "Enzymes",
          "DNA",
          "RNA",
          "Replication",
          "Transcription",
          "Translation",
          "Respiration",
          "Photosynthesis"
        ]
      },
      {
        "title": "Genetics",
        "assessmentCriteria": [
          "Knowing and understanding",
          "Inquiring and designing",
          "Processing and evaluating"
        ],
        "atlSkills": [
          "Thinking skills",
          "Communication skills",
          "Social skills"
        ],
        "commandTerms": [
          "Define",
          "Outline",
          "Describe",
          "Explain",
          "Predict",
          "Discuss"
        ],
        "number": 3,
        "topics": [
          "Genes",
          "Chromosomes",
          "Meiosis",
          "Inheritance",
          "Genetic modification"
        ]
      },
      {
        "title": "Ecology",
        "assessmentCriteria": [
          "Knowing and understanding",
          "Processing and evaluating",
          "Reflecting on the impacts of science"
        ],
        "atlSkills": [
          "Research skills",
          "Thinking skills",
          "Communication skills"
        ],
        "commandTerms": [
          "State",
          "Outline",
          "Describe",
          "Explain",
          "Analyse",
          "Discuss"
        ],
        "number": 4,
        "topics": [
          "Species",
          "Communities",
          "Ecosystems",
          "Energy flow",
          "Carbon cycle",
          "Climate change"
        ]
      },
      {
        "title": "Evolution and Biodiversity",
        "assessmentCriteria": [
          "Knowing and understanding",
          "Processing and evaluating",
          "Reflecting on the impacts of science"
        ],
        "atlSkills": [
          "Thinking skills",
          "Communication skills",
          "Research skills"
        ],
        "commandTerms": [
          "Outline",
          "Describe",
          "Explain",
          "Compare",
          "Discuss",
          "Justify"
        ],
        "number": 5,
        "topics": [
          "Evidence for evolution",
          "Natural selection",
          "Classification",
          "Cladistics"
        ]
      },
      {
        "title": "Human Physiology",
        "assessmentCriteria": [
          "Knowing and understanding",
          "Inquiring and designing",
          "Processing and evaluating"
        ],
        "atlSkills": [
          "Thinking skills",
          "Communication skills",
          "Self-management skills"
        ],
        "commandTerms": [
          "State",
          "Outline",
          "Describe",
          "Explain",
          "Analyse",
          "Evaluate"
        ],
        "number": 6,
        "topics": [
          "Digestion",
          "Blood system",
          "Defence",
          "Gas exchange",
          "Neurons",
          "Hormones",
          "Homeostasis",
          "Reproduction"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 4: Sciences",
    "subject": "Biology",
    "level": "SL",
    "units": [
      {
        "title": "Cell biology",
        "assessmentCriteria": [
          "AO1: Knowledge and understanding",
          "AO2: Application and analysis",
          "AO3: Inquiring and evaluating"
        ],
        "atlSkills": [
          "Thinking skills: Critical thinking",
          "Communication skills: Presenting information",
          "Self-management skills: Organization"
        ],
        "commandTerms": [
          "State",
          "Outline",
          "Describe",
          "Draw",
          "Annotate",
          "Explain"
        ],
        "number": 1,
        "topics": [
          "Introduction to cells",
          "Ultrastructure of cells",
          "Membrane structure",
          "Membrane transport",
          "The origin of cells",
          "Cell division"
        ]
      },
      {
        "title": "Molecular biology",
        "assessmentCriteria": [
          "AO1: Knowledge and understanding",
          "AO2: Application and analysis",
          "AO3: Inquiring and evaluating"
        ],
        "atlSkills": [
          "Thinking skills: Transferring skills",
          "Research skills: Formulating questions",
          "Communication skills: Interpreting data"
        ],
        "commandTerms": [
          "Define",
          "Outline",
          "Describe",
          "Explain",
          "Compare",
          "Distinguish"
        ],
        "number": 2,
        "topics": [
          "Molecules to metabolism",
          "Water",
          "Carbohydrates and lipids",
          "Proteins",
          "Enzymes",
          "Structure of DNA and RNA",
          "DNA replication",
          "Transcription and translation",
          "Cell respiration",
          "Photosynthesis"
        ]
      },
      {
        "title": "Genetics",
        "assessmentCriteria": [
          "AO1: Knowledge and understanding",
          "AO2: Application and analysis",
          "AO3: Inquiring and evaluating"
        ],
        "atlSkills": [
          "Thinking skills: Evaluating evidence",
          "Communication skills: Using scientific language",
          "Social skills: Collaboration"
        ],
        "commandTerms": [
          "State",
          "Outline",
          "Describe",
          "Explain",
          "Predict",
          "Discuss"
        ],
        "number": 3,
        "topics": [
          "Genes",
          "Chromosomes",
          "Meiosis",
          "Inheritance",
          "Genetic modification and biotechnology"
        ]
      },
      {
        "title": "Ecology",
        "assessmentCriteria": [
          "AO1: Knowledge and understanding",
          "AO2: Application and analysis",
          "AO3: Inquiring and evaluating",
          "AO4: Research and experimental skills"
        ],
        "atlSkills": [
          "Research skills: Collecting and processing data",
          "Thinking skills: Identifying problems",
          "Communication skills: Presenting findings"
        ],
        "commandTerms": [
          "State",
          "Outline",
          "Describe",
          "Explain",
          "Analyse",
          "Evaluate"
        ],
        "number": 4,
        "topics": [
          "Species, communities and ecosystems",
          "Energy flow",
          "Carbon cycling",
          "Climate change"
        ]
      },
      {
        "title": "Evolution and biodiversity",
        "assessmentCriteria": [
          "AO1: Knowledge and understanding",
          "AO2: Application and analysis",
          "AO3: Inquiring and evaluating"
        ],
        "atlSkills": [
          "Thinking skills: Synthesizing information",
          "Communication skills: Structuring information",
          "Research skills: Accessing information"
        ],
        "commandTerms": [
          "State",
          "Outline",
          "Describe",
          "Explain",
          "Discuss",
          "Justify"
        ],
        "number": 5,
        "topics": [
          "Evidence for evolution",
          "Natural selection",
          "Classification of biodiversity",
          "Cladistics"
        ]
      },
      {
        "title": "Human physiology",
        "assessmentCriteria": [
          "AO1: Knowledge and understanding",
          "AO2: Application and analysis",
          "AO3: Inquiring and evaluating"
        ],
        "atlSkills": [
          "Thinking skills: Problem-solving",
          "Communication skills: Organizing thoughts",
          "Self-management skills: Time management"
        ],
        "commandTerms": [
          "State",
          "Outline",
          "Describe",
          "Explain",
          "Compare",
          "Analyse"
        ],
        "number": 6,
        "topics": [
          "Digestion",
          "The blood system",
          "Defence against infectious disease",
          "Gas exchange",
          "Neurons and synapses",
          "Hormones, homeostasis and reproduction"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 3: Individuals and Societies",
    "subject": "Business Management",
    "level": "SL",
    "units": [
      {
        "title": "Business organization and environment",
        "assessmentCriteria": [
          "Criterion A: Knowledge and understanding",
          "Criterion B: Application",
          "Criterion C: Synthesis and evaluation",
          "Criterion D: Analytical skills"
        ],
        "atlSkills": [
          "Thinking skills",
          "Communication skills",
          "Research skills"
        ],
        "commandTerms": [
          "Define",
          "Describe",
          "Explain",
          "Analyse",
          "Discuss",
          "Evaluate"
        ],
        "globalContext": "Globalization and sustainability",
        "keyConcept": "Change",
        "number": 1,
        "relatedConcepts": [
          "External environment",
          "Stakeholders",
          "Growth"
        ],
        "topics": [
          "1.1 Introduction to business management",
          "1.2 Types of organizations",
          "1.3 Organizational objectives",
          "1.4 Stakeholders",
          "1.5 External environment (STEEPLE)",
          "1.6 Growth and evolution"
        ]
      },
      {
        "title": "Human resources",
        "assessmentCriteria": [
          "Criterion A: Knowledge and understanding",
          "Criterion B: Application",
          "Criterion C: Synthesis and evaluation",
          "Criterion D: Analytical skills"
        ],
        "atlSkills": [
          "Social skills",
          "Communication skills",
          "Self-management skills"
        ],
        "commandTerms": [
          "Outline",
          "State",
          "Distinguish",
          "Justify",
          "Recommend",
          "Compare"
        ],
        "globalContext": "Identities and relationships",
        "keyConcept": "Culture",
        "number": 2,
        "relatedConcepts": [
          "Cooperation",
          "Efficiency",
          "Motivation"
        ],
        "topics": [
          "2.1 Functions and evolution of human resource management",
          "2.2 Organizational structure",
          "2.3 Leadership and management",
          "2.4 Motivation",
          "2.6 Communication"
        ]
      },
      {
        "title": "Finance and accounts",
        "assessmentCriteria": [
          "Criterion A: Knowledge and understanding",
          "Criterion B: Application",
          "Criterion C: Synthesis and evaluation",
          "Criterion D: Analytical skills"
        ],
        "atlSkills": [
          "Thinking skills",
          "Research skills",
          "Self-management skills"
        ],
        "commandTerms": [
          "Calculate",
          "Construct",
          "Interpret",
          "Advise",
          "Examine",
          "Propose"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Strategy",
        "number": 3,
        "relatedConcepts": [
          "Resources",
          "Risk",
          "Efficiency"
        ],
        "topics": [
          "3.1 Sources of finance",
          "3.2 Costs and revenues",
          "3.3 Break-even analysis",
          "3.4 Final accounts",
          "3.5 Profitability and liquidity ratio analysis",
          "3.7 Cash flow",
          "3.8 Investment appraisal"
        ]
      },
      {
        "title": "Marketing",
        "assessmentCriteria": [
          "Criterion A: Knowledge and understanding",
          "Criterion B: Application",
          "Criterion C: Synthesis and evaluation",
          "Criterion D: Analytical skills"
        ],
        "atlSkills": [
          "Communication skills",
          "Thinking skills",
          "Research skills"
        ],
        "commandTerms": [
          "Identify",
          "Explain",
          "Suggest",
          "Discuss",
          "Evaluate",
          "Recommend"
        ],
        "globalContext": "Personal and cultural expression",
        "keyConcept": "Innovation",
        "number": 4,
        "relatedConcepts": [
          "Customers",
          "Markets",
          "Technology"
        ],
        "topics": [
          "4.1 The role of marketing",
          "4.2 Marketing planning",
          "4.4 Market research",
          "4.5 The four Ps",
          "4.6 E-commerce"
        ]
      },
      {
        "title": "Operations management",
        "assessmentCriteria": [
          "Criterion A: Knowledge and understanding",
          "Criterion B: Application",
          "Criterion C: Synthesis and evaluation",
          "Criterion D: Analytical skills"
        ],
        "atlSkills": [
          "Thinking skills",
          "Self-management skills",
          "Social skills"
        ],
        "commandTerms": [
          "Outline",
          "Describe",
          "Analyse",
          "Compare",
          "Justify",
          "Recommend"
        ],
        "globalContext": "Globalization and sustainability",
        "keyConcept": "Efficiency",
        "number": 5,
        "relatedConcepts": [
          "Resources",
          "Sustainability",
          "Technology"
        ],
        "topics": [
          "5.1 The role of operations management",
          "5.2 Production methods",
          "5.3 Lean production and quality management",
          "5.4 Location"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 4: Sciences",
    "subject": "Chemistry",
    "level": "HL",
    "units": [
      {
        "title": "Stoichiometric relationships",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Information literacy",
          "Critical thinking"
        ],
        "commandTerms": [
          "Define",
          "State",
          "Calculate",
          "Determine",
          "Explain"
        ],
        "number": 1,
        "topics": [
          "Introduction to the particulate nature of matter and chemical change",
          "The mole concept",
          "Reacting masses and volumes"
        ]
      },
      {
        "title": "Atomic structure",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Research skills",
          "Data interpretation"
        ],
        "commandTerms": [
          "Describe",
          "Explain",
          "Deduce",
          "Outline",
          "Identify"
        ],
        "number": 2,
        "topics": [
          "Atoms of the elements",
          "Electron configuration"
        ]
      },
      {
        "title": "Periodicity",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Critical thinking",
          "Communication"
        ],
        "commandTerms": [
          "Compare",
          "Contrast",
          "Discuss",
          "Predict",
          "Explain"
        ],
        "number": 3,
        "topics": [
          "The periodic table",
          "Main-group elements"
        ]
      },
      {
        "title": "Chemical bonding and structure",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Conceptual understanding",
          "Problem-solving"
        ],
        "commandTerms": [
          "Draw",
          "Explain",
          "Predict",
          "Justify",
          "Describe",
          "Deduce"
        ],
        "number": 4,
        "topics": [
          "Ionic bonding and structure",
          "Covalent bonding",
          "Covalent structures",
          "Intermolecular forces",
          "Metallic bonding"
        ]
      },
      {
        "title": "Energetics/Thermochemistry",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Data processing",
          "Critical thinking"
        ],
        "commandTerms": [
          "Calculate",
          "Determine",
          "Explain",
          "Predict",
          "Discuss"
        ],
        "number": 5,
        "topics": [
          "Measuring energy changes",
          "Hess's Law",
          "Bond enthalpies"
        ]
      },
      {
        "title": "Chemical kinetics",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Experimental design",
          "Data analysis"
        ],
        "commandTerms": [
          "Explain",
          "Determine",
          "Predict",
          "Sketch",
          "Analyse"
        ],
        "number": 6,
        "topics": [
          "Collision theory and rates of reaction"
        ]
      },
      {
        "title": "Equilibrium",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Problem-solving",
          "Critical thinking"
        ],
        "commandTerms": [
          "State",
          "Explain",
          "Deduce",
          "Predict",
          "Calculate"
        ],
        "number": 7,
        "topics": [
          "Dynamic equilibrium",
          "The position of equilibrium"
        ]
      },
      {
        "title": "Acids and bases",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Data interpretation",
          "Application"
        ],
        "commandTerms": [
          "Define",
          "Explain",
          "Calculate",
          "Sketch",
          "Discuss",
          "Predict"
        ],
        "number": 8,
        "topics": [
          "Theories of acids and bases",
          "Properties of acids and bases",
          "pH",
          "Acid-base titrations"
        ]
      },
      {
        "title": "Redox processes",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Problem-solving",
          "Conceptual understanding"
        ],
        "commandTerms": [
          "Define",
          "Identify",
          "Construct",
          "Explain",
          "Predict",
          "Calculate"
        ],
        "number": 9,
        "topics": [
          "Oxidation and reduction",
          "Electrochemical cells"
        ]
      },
      {
        "title": "Organic chemistry",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Visualisation",
          "Naming conventions"
        ],
        "commandTerms": [
          "Draw",
          "Name",
          "Classify",
          "Describe",
          "Explain",
          "Deduce"
        ],
        "number": 10,
        "topics": [
          "Fundamentals of organic chemistry",
          "Alkanes",
          "Alkenes",
          "Alcohols",
          "Halogenoalkanes",
          "Reaction pathways"
        ]
      },
      {
        "title": "Measurement and data processing",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Data analysis",
          "Scientific inquiry"
        ],
        "commandTerms": [
          "State",
          "Calculate",
          "Determine",
          "Interpret",
          "Evaluate",
          "Justify"
        ],
        "number": 11,
        "topics": [
          "Uncertainties and errors in measurement",
          "Graphical techniques",
          "Spectroscopic identification of organic compounds"
        ]
      },
      {
        "title": "Atomic structure (AHL)",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Conceptual understanding",
          "Problem-solving"
        ],
        "commandTerms": [
          "Explain",
          "Deduce",
          "Justify",
          "Predict"
        ],
        "number": 12,
        "topics": [
          "Electron configuration"
        ]
      },
      {
        "title": "The periodic table—the transition metals (AHL)",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Critical thinking",
          "Data interpretation"
        ],
        "commandTerms": [
          "Describe",
          "Explain",
          "Compare",
          "Deduce"
        ],
        "number": 13,
        "topics": [
          "Transition elements"
        ]
      },
      {
        "title": "Chemical bonding and structure (AHL)",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Visualisation",
          "Conceptual understanding"
        ],
        "commandTerms": [
          "Draw",
          "Explain",
          "Predict",
          "Justify",
          "Deduce"
        ],
        "number": 14,
        "topics": [
          "Further aspects of covalent bonding and structure"
        ]
      },
      {
        "title": "Energetics/Thermochemistry (AHL)",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Data processing",
          "Critical thinking"
        ],
        "commandTerms": [
          "Calculate",
          "Determine",
          "Explain",
          "Predict",
          "Discuss"
        ],
        "number": 15,
        "topics": [
          "Energy cycles",
          "Entropy and spontaneity"
        ]
      },
      {
        "title": "Chemical kinetics (AHL)",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Experimental design",
          "Data analysis"
        ],
        "commandTerms": [
          "Explain",
          "Determine",
          "Predict",
          "Sketch",
          "Analyse"
        ],
        "number": 16,
        "topics": [
          "Rate expression and reaction mechanism",
          "Activation energy"
        ]
      },
      {
        "title": "Equilibrium (AHL)",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Problem-solving",
          "Critical thinking"
        ],
        "commandTerms": [
          "State",
          "Explain",
          "Deduce",
          "Predict",
          "Calculate"
        ],
        "number": 17,
        "topics": [
          "The equilibrium law"
        ]
      },
      {
        "title": "Acids and bases (AHL)",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Data interpretation",
          "Application"
        ],
        "commandTerms": [
          "Define",
          "Explain",
          "Calculate",
          "Sketch",
          "Discuss",
          "Predict"
        ],
        "number": 18,
        "topics": [
          "Strong and weak acids and bases",
          "Buffer solutions",
          "Acid-base indicators",
          "pH curves"
        ]
      },
      {
        "title": "Redox processes (AHL)",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Problem-solving",
          "Conceptual understanding"
        ],
        "commandTerms": [
          "Define",
          "Identify",
          "Construct",
          "Explain",
          "Predict",
          "Calculate"
        ],
        "number": 19,
        "topics": [
          "Standard electrode potentials",
          "Electrolysis"
        ]
      },
      {
        "title": "Organic chemistry (AHL)",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Visualisation",
          "Naming conventions",
          "Problem-solving"
        ],
        "commandTerms": [
          "Draw",
          "Name",
          "Classify",
          "Describe",
          "Explain",
          "Deduce",
          "Propose"
        ],
        "number": 20,
        "topics": [
          "Structure",
          "Stereoisomerism",
          "Organic synthesis",
          "Reaction mechanisms"
        ]
      },
      {
        "title": "Measurement and analysis (AHL)",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Data analysis",
          "Scientific inquiry",
          "Interpretation"
        ],
        "commandTerms": [
          "State",
          "Calculate",
          "Determine",
          "Interpret",
          "Evaluate",
          "Justify"
        ],
        "number": 21,
        "topics": [
          "Spectroscopic identification of organic compounds (NMR, X-ray crystallography)"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 4: Sciences",
    "subject": "Chemistry",
    "level": "SL",
    "units": [
      {
        "title": "Stoichiometric relationships",
        "assessmentCriteria": [
          "Knowing and understanding",
          "Processing and evaluating"
        ],
        "atlSkills": [
          "Critical thinking",
          "Applying knowledge"
        ],
        "commandTerms": [
          "Define",
          "State",
          "Calculate",
          "Determine",
          "Explain"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Quantity",
        "number": 1,
        "relatedConcepts": [
          "Evidence",
          "Measurement"
        ],
        "topics": [
          "Introduction to the particulate nature of matter and chemical change",
          "The mole concept",
          "Reacting masses and volumes"
        ]
      },
      {
        "title": "Atomic structure",
        "assessmentCriteria": [
          "Knowing and understanding",
          "Inquiring and designing"
        ],
        "atlSkills": [
          "Analyzing information",
          "Synthesizing ideas"
        ],
        "commandTerms": [
          "Describe",
          "Explain",
          "State",
          "Outline",
          "Deduce"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Models",
        "number": 2,
        "relatedConcepts": [
          "Evidence",
          "Structure"
        ],
        "topics": [
          "Atoms of the elements",
          "Electron configuration"
        ]
      },
      {
        "title": "Periodicity",
        "assessmentCriteria": [
          "Knowing and understanding",
          "Reflecting on the impacts of science"
        ],
        "atlSkills": [
          "Comparing and contrasting",
          "Interpreting data"
        ],
        "commandTerms": [
          "Describe",
          "Explain",
          "Compare",
          "Predict",
          "Discuss"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Patterns",
        "number": 3,
        "relatedConcepts": [
          "Classification",
          "Prediction"
        ],
        "topics": [
          "The periodic table",
          "Periodic trends"
        ]
      },
      {
        "title": "Chemical bonding and structure",
        "assessmentCriteria": [
          "Knowing and understanding",
          "Processing and evaluating"
        ],
        "atlSkills": [
          "Analyzing concepts",
          "Drawing diagrams"
        ],
        "commandTerms": [
          "Draw",
          "Explain",
          "Describe",
          "Predict",
          "Justify"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Structure",
        "number": 4,
        "relatedConcepts": [
          "Function",
          "Interaction"
        ],
        "topics": [
          "Ionic bonding and structure",
          "Covalent bonding",
          "Covalent structures",
          "Intermolecular forces",
          "Metallic bonding"
        ]
      },
      {
        "title": "Energetics/thermochemistry",
        "assessmentCriteria": [
          "Knowing and understanding",
          "Inquiring and designing"
        ],
        "atlSkills": [
          "Problem-solving",
          "Applying knowledge"
        ],
        "commandTerms": [
          "Calculate",
          "Determine",
          "Explain",
          "Outline",
          "Predict"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Energy",
        "number": 5,
        "relatedConcepts": [
          "Change",
          "Transformation"
        ],
        "topics": [
          "Measuring energy changes",
          "Hess's Law",
          "Bond enthalpies",
          "Energy cycles"
        ]
      },
      {
        "title": "Chemical kinetics",
        "assessmentCriteria": [
          "Knowing and understanding",
          "Processing and evaluating"
        ],
        "atlSkills": [
          "Analyzing data",
          "Interpreting graphs"
        ],
        "commandTerms": [
          "Describe",
          "Explain",
          "Predict",
          "Sketch",
          "Interpret"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Change",
        "number": 6,
        "relatedConcepts": [
          "Rate",
          "Factors"
        ],
        "topics": [
          "Rates of reaction",
          "Collision theory and factors affecting reaction rates",
          "Activation energy"
        ]
      },
      {
        "title": "Equilibrium",
        "assessmentCriteria": [
          "Knowing and understanding",
          "Reflecting on the impacts of science"
        ],
        "atlSkills": [
          "Evaluating evidence",
          "Synthesizing ideas"
        ],
        "commandTerms": [
          "State",
          "Explain",
          "Predict",
          "Deduce",
          "Discuss"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Equilibrium",
        "number": 7,
        "relatedConcepts": [
          "Systems",
          "Balance"
        ],
        "topics": [
          "Dynamic equilibrium",
          "The position of equilibrium"
        ]
      },
      {
        "title": "Acids and bases",
        "assessmentCriteria": [
          "Knowing and understanding",
          "Inquiring and designing"
        ],
        "atlSkills": [
          "Applying concepts",
          "Analyzing information"
        ],
        "commandTerms": [
          "Define",
          "Explain",
          "Describe",
          "Calculate",
          "Predict",
          "Outline"
        ],
        "globalContext": "Global interactions",
        "keyConcept": "Systems",
        "number": 8,
        "relatedConcepts": [
          "Interaction",
          "pH"
        ],
        "topics": [
          "Theories of acids and bases",
          "Properties of acids and bases",
          "The pH scale",
          "Strong and weak acids and bases",
          "Acid deposition"
        ]
      },
      {
        "title": "Redox processes",
        "assessmentCriteria": [
          "Knowing and understanding",
          "Processing and evaluating"
        ],
        "atlSkills": [
          "Problem-solving",
          "Critical thinking"
        ],
        "commandTerms": [
          "Define",
          "Explain",
          "Determine",
          "Predict",
          "Construct",
          "Outline"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Transformation",
        "number": 9,
        "relatedConcepts": [
          "Energy",
          "Change"
        ],
        "topics": [
          "Oxidation and reduction",
          "Electrochemical cells"
        ]
      },
      {
        "title": "Organic chemistry",
        "assessmentCriteria": [
          "Knowing and understanding",
          "Inquiring and designing"
        ],
        "atlSkills": [
          "Classifying compounds",
          "Synthesizing information"
        ],
        "commandTerms": [
          "Draw",
          "Name",
          "Describe",
          "Explain",
          "Predict",
          "Outline"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Structure",
        "number": 10,
        "relatedConcepts": [
          "Function",
          "Synthesis"
        ],
        "topics": [
          "Fundamentals of organic chemistry",
          "Alkanes",
          "Alkenes",
          "Alcohols",
          "Halogenoalkanes",
          "Reaction pathways"
        ]
      },
      {
        "title": "Measurement and data processing",
        "assessmentCriteria": [
          "Knowing and understanding",
          "Processing and evaluating"
        ],
        "atlSkills": [
          "Evaluating data",
          "Interpreting results"
        ],
        "commandTerms": [
          "State",
          "Calculate",
          "Determine",
          "Interpret",
          "Evaluate",
          "Justify"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Validity",
        "number": 11,
        "relatedConcepts": [
          "Evidence",
          "Uncertainty"
        ],
        "topics": [
          "Uncertainties and errors in measurement and results",
          "Graphical techniques",
          "Spectroscopic identification of organic compounds"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 4: Sciences",
    "subject": "Computer Science",
    "level": "SL",
    "units": [
      {
        "title": "System fundamentals",
        "assessmentCriteria": [
          "A: Planning and analysis",
          "D: Evaluation"
        ],
        "atlSkills": [
          "Critical thinking",
          "Information literacy",
          "Communication"
        ],
        "commandTerms": [
          "Define",
          "Describe",
          "Explain",
          "Outline",
          "Identify",
          "Discuss"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Systems",
        "number": 1,
        "relatedConcepts": [
          "Ethics",
          "Society",
          "Reliability",
          "Security"
        ],
        "topics": [
          "Systems",
          "Components",
          "Purpose",
          "Interactions",
          "Social/ethical issues",
          "Security"
        ]
      },
      {
        "title": "Computer organization",
        "assessmentCriteria": [
          "A: Planning and analysis",
          "D: Evaluation"
        ],
        "atlSkills": [
          "Critical thinking",
          "Information literacy",
          "Research"
        ],
        "commandTerms": [
          "Define",
          "Describe",
          "Explain",
          "Outline",
          "Identify",
          "Compare"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Systems",
        "number": 2,
        "relatedConcepts": [
          "Abstraction",
          "Data",
          "Efficiency",
          "Memory"
        ],
        "topics": [
          "Hardware",
          "Software",
          "Operating systems",
          "Binary",
          "Data representation",
          "Logic gates"
        ]
      },
      {
        "title": "Networks",
        "assessmentCriteria": [
          "A: Planning and analysis",
          "D: Evaluation"
        ],
        "atlSkills": [
          "Critical thinking",
          "Information literacy",
          "Communication"
        ],
        "commandTerms": [
          "Define",
          "Describe",
          "Explain",
          "Outline",
          "Identify",
          "Discuss"
        ],
        "globalContext": "Globalization and sustainability",
        "keyConcept": "Communication",
        "number": 3,
        "relatedConcepts": [
          "Networks",
          "Protocols",
          "Security",
          "Interdependence"
        ],
        "topics": [
          "Network types",
          "Protocols",
          "Layers",
          "Security",
          "Wireless",
          "Hardware",
          "Software"
        ]
      },
      {
        "title": "Computational thinking, problem-solving and programming",
        "assessmentCriteria": [
          "A: Planning and analysis",
          "B: Solution design",
          "C: Development and testing",
          "D: Evaluation"
        ],
        "atlSkills": [
          "Problem-solving",
          "Creative thinking",
          "Self-management"
        ],
        "commandTerms": [
          "Analyze",
          "Design",
          "Develop",
          "Evaluate",
          "Implement",
          "Justify",
          "Construct"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Logic",
        "number": 4,
        "relatedConcepts": [
          "Algorithms",
          "Problem-solving",
          "Design",
          "Efficiency",
          "Abstraction"
        ],
        "topics": [
          "Algorithms",
          "Data structures",
          "Programming concepts",
          "Problem-solving",
          "Pseudocode",
          "Flowcharts",
          "Testing"
        ]
      },
      {
        "title": "Optional Topic: Databases",
        "assessmentCriteria": [
          "A: Planning and analysis",
          "B: Solution design",
          "C: Development and testing",
          "D: Evaluation"
        ],
        "atlSkills": [
          "Critical thinking",
          "Information literacy",
          "Problem-solving"
        ],
        "commandTerms": [
          "Design",
          "Develop",
          "Explain",
          "Implement",
          "Justify",
          "Construct"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Systems",
        "number": 5,
        "relatedConcepts": [
          "Data",
          "Information",
          "Security",
          "Efficiency"
        ],
        "topics": [
          "Data models",
          "Relational databases",
          "SQL",
          "Queries",
          "Security",
          "Integrity"
        ]
      },
      {
        "title": "Optional Topic: Web Science",
        "assessmentCriteria": [
          "A: Planning and analysis",
          "B: Solution design",
          "C: Development and testing",
          "D: Evaluation"
        ],
        "atlSkills": [
          "Creative thinking",
          "Problem-solving",
          "Communication"
        ],
        "commandTerms": [
          "Design",
          "Develop",
          "Explain",
          "Implement",
          "Justify",
          "Evaluate"
        ],
        "globalContext": "Globalization and sustainability",
        "keyConcept": "Communication",
        "number": 6,
        "relatedConcepts": [
          "Networks",
          "Ethics",
          "Society",
          "Interdependence"
        ],
        "topics": [
          "HTML",
          "CSS",
          "JavaScript",
          "Web servers",
          "Client/server",
          "Security",
          "Ethical issues"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 3: Individuals and Societies",
    "subject": "Economics",
    "level": "HL",
    "units": [
      {
        "title": "Microeconomics",
        "assessmentCriteria": [
          "AO1",
          "AO2",
          "AO3",
          "AO4"
        ],
        "atlSkills": [
          "Critical thinking",
          "Research skills",
          "Communication skills"
        ],
        "commandTerms": [
          "Define",
          "Explain",
          "Analyse",
          "Evaluate",
          "Discuss",
          "Compare"
        ],
        "number": 1,
        "topics": [
          "Demand and supply",
          "Elasticities",
          "Government intervention",
          "Market failure",
          "Theory of the firm and market structures (HL)"
        ]
      },
      {
        "title": "Macroeconomics",
        "assessmentCriteria": [
          "AO1",
          "AO2",
          "AO3",
          "AO4"
        ],
        "atlSkills": [
          "Information literacy",
          "Critical thinking",
          "Transfer skills"
        ],
        "commandTerms": [
          "State",
          "Outline",
          "Examine",
          "Distinguish",
          "Justify",
          "To what extent"
        ],
        "number": 2,
        "topics": [
          "Overall economic activity",
          "Aggregate demand and supply",
          "Macroeconomic objectives",
          "Economics of inequality and poverty (HL)",
          "Demand-side and supply-side policies"
        ]
      },
      {
        "title": "The Global Economy",
        "assessmentCriteria": [
          "AO1",
          "AO2",
          "AO3",
          "AO4"
        ],
        "atlSkills": [
          "Communication skills",
          "Critical thinking",
          "Research skills"
        ],
        "commandTerms": [
          "Describe",
          "Explain",
          "Analyse",
          "Evaluate",
          "Discuss",
          "Compare"
        ],
        "number": 3,
        "topics": [
          "International trade",
          "Exchange rates",
          "Balance of payments",
          "Economic integration",
          "Terms of trade (HL)"
        ]
      },
      {
        "title": "The Economics of Development",
        "assessmentCriteria": [
          "AO1",
          "AO2",
          "AO3",
          "AO4"
        ],
        "atlSkills": [
          "Critical thinking",
          "Social skills",
          "Self-management skills"
        ],
        "commandTerms": [
          "Define",
          "Explain",
          "Analyse",
          "Evaluate",
          "Discuss",
          "Examine"
        ],
        "number": 4,
        "topics": [
          "Sources of economic growth/development",
          "Consequences and barriers to development",
          "Role of international trade, FDI, aid, debt",
          "World Bank and IMF",
          "Economics of the environment (HL)"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 3: Individuals and Societies",
    "subject": "Economics",
    "level": "SL",
    "units": [
      {
        "title": "Foundations of economics",
        "assessmentCriteria": [
          "AO1",
          "AO2",
          "AO3",
          "AO4"
        ],
        "atlSkills": [
          "Thinking skills (critical thinking)",
          "Research skills (information literacy)"
        ],
        "commandTerms": [
          "Define",
          "Describe",
          "Explain",
          "Outline",
          "Identify"
        ],
        "number": 1,
        "topics": [
          "Scarcity, choice, and opportunity cost",
          "The basic economic questions",
          "Production possibilities curve",
          "Circular flow of income",
          "Types of economic systems",
          "Economic growth and development",
          "The role of economic models",
          "Rational economic decision-making"
        ]
      },
      {
        "title": "Microeconomics",
        "assessmentCriteria": [
          "AO1",
          "AO2",
          "AO3",
          "AO4"
        ],
        "atlSkills": [
          "Thinking skills (critical thinking, problem-solving)",
          "Communication skills (interpreting and presenting information)"
        ],
        "commandTerms": [
          "Analyse",
          "Compare",
          "Contrast",
          "Discuss",
          "Evaluate",
          "Examine"
        ],
        "number": 2,
        "topics": [
          "Demand",
          "Supply",
          "Elasticities (PED, YED, XED, PES)",
          "Role of government in microeconomics (taxes, subsidies, price controls)",
          "Market failure (externalities, public goods, common access resources, asymmetric information)",
          "Theory of the firm (costs, revenues, profit, market structures)"
        ]
      },
      {
        "title": "Macroeconomics",
        "assessmentCriteria": [
          "AO1",
          "AO2",
          "AO3",
          "AO4"
        ],
        "atlSkills": [
          "Thinking skills (systems thinking)",
          "Social skills (collaboration)",
          "Self-management skills (organization)"
        ],
        "commandTerms": [
          "Analyse",
          "Discuss",
          "Evaluate",
          "Explain",
          "Justify",
          "Recommend"
        ],
        "number": 3,
        "topics": [
          "Economic activity (GDP, GNI)",
          "Aggregate demand",
          "Aggregate supply",
          "Macroeconomic objectives",
          "Unemployment",
          "Inflation",
          "Business cycle",
          "Fiscal policy",
          "Monetary policy",
          "Supply-side policies"
        ]
      },
      {
        "title": "The Global Economy",
        "assessmentCriteria": [
          "AO1",
          "AO2",
          "AO3",
          "AO4"
        ],
        "atlSkills": [
          "Research skills (information literacy)",
          "Communication skills (interpreting and presenting data)",
          "Thinking skills (ethical thinking)"
        ],
        "commandTerms": [
          "Analyse",
          "Discuss",
          "Evaluate",
          "Examine",
          "Explain",
          "To what extent"
        ],
        "number": 4,
        "topics": [
          "International trade (absolute and comparative advantage, protectionism)",
          "Exchange rates",
          "Balance of payments",
          "Economic integration",
          "Terms of trade",
          "Role of the WTO",
          "Development economics (economic development vs. economic growth, sources, barriers, strategies, role of international aid)"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 1: Studies in Language and Literature",
    "subject": "English A: Language and Literature",
    "level": "HL",
    "units": [
      {
        "title": "Readers, writers and texts",
        "assessmentCriteria": [
          "Understanding and interpretation",
          "Analysis and evaluation",
          "Focus, organization and development",
          "Language"
        ],
        "atlSkills": [
          "Critical thinking",
          "Interpreting meaning",
          "Expressing ideas"
        ],
        "commandTerms": [
          "Analyze",
          "Interpret",
          "Explain",
          "Discuss",
          "Evaluate"
        ],
        "number": 1,
        "topics": [
          "Authorial choices",
          "Audience and purpose",
          "Context",
          "Interpretation",
          "Literary and linguistic features"
        ]
      },
      {
        "title": "Time and space",
        "assessmentCriteria": [
          "Understanding and interpretation",
          "Analysis and evaluation",
          "Focus, organization and development",
          "Language"
        ],
        "atlSkills": [
          "Research skills",
          "Understanding perspectives",
          "Making connections"
        ],
        "commandTerms": [
          "Explore",
          "Examine",
          "Consider",
          "Relate",
          "Compare"
        ],
        "number": 2,
        "topics": [
          "Contextual influences",
          "Cultural perspectives",
          "Representation",
          "Values and beliefs"
        ]
      },
      {
        "title": "Intertextuality: connecting texts",
        "assessmentCriteria": [
          "Understanding and interpretation",
          "Analysis and evaluation",
          "Focus, organization and development",
          "Language"
        ],
        "atlSkills": [
          "Synthesizing ideas",
          "Structuring arguments",
          "Evaluating evidence"
        ],
        "commandTerms": [
          "Compare",
          "Contrast",
          "Justify",
          "Argue",
          "Synthesize",
          "Discuss"
        ],
        "number": 3,
        "topics": [
          "Connections between texts",
          "Genre conventions",
          "Literary traditions",
          "Global issues",
          "Transformation"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 1: Studies in Language and Literature",
    "subject": "English A: Language and Literature",
    "level": "SL",
    "units": [
      {
        "title": "Paper 1: Guided Textual Analysis",
        "assessmentCriteria": [
          "Understanding and interpretation",
          "Analysis and evaluation",
          "Focus and organization",
          "Language"
        ],
        "atlSkills": [
          "Critical thinking",
          "Interpreting ideas",
          "Identifying relevant information"
        ],
        "commandTerms": [
          "Analyse",
          "Evaluate",
          "Explain",
          "Interpret",
          "Comment",
          "Discuss"
        ],
        "number": 1,
        "topics": [
          "Unseen literary and non-literary texts",
          "Rhetorical analysis",
          "Stylistic features",
          "Authorial choices",
          "Audience, purpose, context"
        ]
      },
      {
        "title": "Paper 2: Comparative Essay",
        "assessmentCriteria": [
          "Understanding and interpretation",
          "Analysis and evaluation",
          "Focus and organization",
          "Language"
        ],
        "atlSkills": [
          "Critical thinking",
          "Synthesizing information",
          "Structuring arguments"
        ],
        "commandTerms": [
          "Compare",
          "Contrast",
          "Discuss",
          "Analyse",
          "Examine",
          "Explore"
        ],
        "number": 2,
        "topics": [
          "Comparative analysis of literary works",
          "Themes, characters, settings, literary techniques",
          "Global issues",
          "Textual connections"
        ]
      },
      {
        "title": "Individual Oral (IO)",
        "assessmentCriteria": [
          "Knowledge, understanding and interpretation",
          "Analysis and evaluation",
          "Focus and organization",
          "Language"
        ],
        "atlSkills": [
          "Oral communication",
          "Critical thinking",
          "Planning and time management"
        ],
        "commandTerms": [
          "Explore",
          "Discuss",
          "Analyse",
          "Explain",
          "Interpret",
          "Present"
        ],
        "number": 3,
        "topics": [
          "Global issue exploration across literary and non-literary texts",
          "Authorial choices",
          "Audience, purpose, context",
          "Oral presentation"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 2: Language Acquisition",
    "subject": "French B",
    "level": "SL",
    "units": [
      {
        "title": "Identities",
        "assessmentCriteria": [
          "A: Receptive skills",
          "B: Productive skills",
          "C: Interacting",
          "D: Cultural understanding"
        ],
        "atlSkills": [
          "Communication (interpreting and expressing)",
          "Self-management (time management)",
          "Social (collaboration)"
        ],
        "commandTerms": [
          "Describe",
          "Explain",
          "Compare",
          "Justify",
          "Analyze",
          "Discuss"
        ],
        "number": 1,
        "topics": [
          "Personal attributes",
          "Personal relationships",
          "Eating and drinking",
          "Physical well-being"
        ]
      },
      {
        "title": "Experiences",
        "assessmentCriteria": [
          "A: Receptive skills",
          "B: Productive skills",
          "C: Interacting",
          "D: Cultural understanding"
        ],
        "atlSkills": [
          "Research (finding, evaluating, synthesizing)",
          "Thinking (critical thinking)",
          "Communication (negotiating meaning)"
        ],
        "commandTerms": [
          "Identify",
          "Outline",
          "Summarize",
          "Evaluate",
          "Interpret",
          "Present"
        ],
        "number": 2,
        "topics": [
          "Daily routine",
          "Leisure",
          "Holidays and travel",
          "Festivals and celebrations",
          "Life stories"
        ]
      },
      {
        "title": "Human ingenuity",
        "assessmentCriteria": [
          "A: Receptive skills",
          "B: Productive skills",
          "C: Interacting",
          "D: Cultural understanding"
        ],
        "atlSkills": [
          "Thinking (transferring skills)",
          "Communication (presenting information)",
          "Self-management (goal setting)"
        ],
        "commandTerms": [
          "State",
          "Illustrate",
          "Examine",
          "Propose",
          "Argue",
          "Reflect"
        ],
        "number": 3,
        "topics": [
          "Entertainment",
          "Artistic expression",
          "Communication and media",
          "Technology",
          "Scientific innovation"
        ]
      },
      {
        "title": "Social organization",
        "assessmentCriteria": [
          "A: Receptive skills",
          "B: Productive skills",
          "C: Interacting",
          "D: Cultural understanding"
        ],
        "atlSkills": [
          "Social (empathy)",
          "Research (ethical use of information)",
          "Thinking (analyzing arguments)"
        ],
        "commandTerms": [
          "Define",
          "Distinguish",
          "Justify",
          "Debate",
          "Synthesize",
          "Conclude"
        ],
        "number": 4,
        "topics": [
          "Education",
          "The workplace",
          "Law and order",
          "Social issues",
          "Human rights",
          "Equality",
          "Urban and rural environment"
        ]
      },
      {
        "title": "Sharing the planet",
        "assessmentCriteria": [
          "A: Receptive skills",
          "B: Productive skills",
          "C: Interacting",
          "D: Cultural understanding"
        ],
        "atlSkills": [
          "Thinking (evaluating evidence)",
          "Communication (persuading)",
          "Self-management (resilience)"
        ],
        "commandTerms": [
          "Explain",
          "Discuss",
          "Analyze",
          "Evaluate",
          "Recommend",
          "Formulate"
        ],
        "number": 5,
        "topics": [
          "Environment",
          "Global issues",
          "Poverty and famine",
          "Peace and conflict",
          "Ethics",
          "Globalization",
          "Migration"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 3: Individuals and Societies",
    "subject": "Geography",
    "level": "SL",
    "units": [
      {
        "title": "Geographic perspectives - global change",
        "assessmentCriteria": [
          "A: Knowledge and understanding",
          "B: Application and analysis",
          "C: Synthesis and evaluation",
          "D: Selected response"
        ],
        "atlSkills": [
          "Thinking skills (critical thinking)",
          "Communication skills (interpreting data)",
          "Research skills (information literacy)"
        ],
        "commandTerms": [
          "Describe",
          "Explain",
          "Analyse",
          "Evaluate",
          "Compare",
          "Distinguish"
        ],
        "globalContext": "Global change and interconnectedness",
        "keyConcept": "Change",
        "number": 1,
        "relatedConcepts": [
          "Interconnection",
          "Scale",
          "Sustainability",
          "Vulnerability",
          "Resilience"
        ],
        "topics": [
          "Population distribution - changing population",
          "Global climate - vulnerability and resilience",
          "Global risks - geopolitical and economic risks"
        ]
      },
      {
        "title": "Freshwater - oceans and coastal margins",
        "assessmentCriteria": [
          "A: Knowledge and understanding",
          "B: Application and analysis",
          "C: Synthesis and evaluation"
        ],
        "atlSkills": [
          "Thinking skills (creative thinking)",
          "Social skills (collaboration)",
          "Self-management skills (organization)"
        ],
        "commandTerms": [
          "Outline",
          "State",
          "Examine",
          "Discuss",
          "Justify",
          "Suggest"
        ],
        "globalContext": "Resource management and environmental sustainability",
        "keyConcept": "Sustainability",
        "number": 2,
        "relatedConcepts": [
          "Place",
          "Process",
          "Interconnection",
          "Management",
          "Scarcity"
        ],
        "topics": [
          "The water cycle and water scarcity",
          "Oceans and coastal margins",
          "Managing water resources"
        ]
      },
      {
        "title": "Urban environments",
        "assessmentCriteria": [
          "A: Knowledge and understanding",
          "B: Application and analysis",
          "C: Synthesis and evaluation"
        ],
        "atlSkills": [
          "Communication skills (presenting information)",
          "Research skills (data collection)",
          "Thinking skills (transfer)"
        ],
        "commandTerms": [
          "Define",
          "Identify",
          "Account for",
          "To what extent",
          "Assess",
          "Propose"
        ],
        "globalContext": "Human settlement and development",
        "keyConcept": "Place",
        "number": 3,
        "relatedConcepts": [
          "Change",
          "Sustainability",
          "Inequality",
          "Planning",
          "Development"
        ],
        "topics": [
          "Urban growth and change",
          "Urban environmental and social challenges",
          "Sustainable urban strategies"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 3: Individuals and Societies",
    "subject": "History",
    "level": "HL",
    "units": [
      {
        "title": "The Move to Global War (Paper 1)",
        "assessmentCriteria": [
          "Source analysis",
          "Contextualization",
          "Synthesis and evaluation"
        ],
        "atlSkills": [
          "Critical thinking",
          "Information literacy",
          "Communication"
        ],
        "commandTerms": [
          "Analyze",
          "Compare",
          "Contrast",
          "Evaluate",
          "Discuss",
          "Examine"
        ],
        "number": 1,
        "topics": [
          "Japanese expansionism",
          "German and Italian expansionism",
          "International responses to aggression"
        ]
      },
      {
        "title": "World History Topics: Causes, Practices and Effects of Wars (Paper 2)",
        "assessmentCriteria": [
          "Knowledge and understanding",
          "Application and analysis",
          "Synthesis and evaluation"
        ],
        "atlSkills": [
          "Research",
          "Critical thinking",
          "Communication"
        ],
        "commandTerms": [
          "Analyze",
          "Discuss",
          "Evaluate",
          "Examine",
          "To what extent",
          "Compare and contrast"
        ],
        "number": 2,
        "topics": [
          "Causes of 20th-century wars",
          "Nature of warfare",
          "Effects of wars"
        ]
      },
      {
        "title": "HL Option 3: History of Europe: Imperial Russia, revolutions and the emergence of Soviet State 1853-1924 (Paper 3)",
        "assessmentCriteria": [
          "Knowledge and understanding",
          "Application and analysis",
          "Synthesis and evaluation",
          "Historical interpretation"
        ],
        "atlSkills": [
          "Research",
          "Critical thinking",
          "Organization"
        ],
        "commandTerms": [
          "Analyze",
          "Discuss",
          "Evaluate",
          "Examine",
          "To what extent",
          "Compare and contrast"
        ],
        "number": 3,
        "topics": [
          "Tsarist Russia",
          "1905 Revolution",
          "WWI impact",
          "February/October Revolutions",
          "Civil War",
          "Lenin's rule"
        ]
      },
      {
        "title": "Historical Investigation (Internal Assessment)",
        "assessmentCriteria": [
          "Identification and evaluation of sources",
          "Investigation",
          "Reflection"
        ],
        "atlSkills": [
          "Research",
          "Critical thinking",
          "Self-management"
        ],
        "commandTerms": [
          "Analyze",
          "Evaluate",
          "Discuss",
          "Examine",
          "Assess",
          "Justify"
        ],
        "number": 4,
        "topics": [
          "Student-chosen historical question",
          "Research methodology",
          "Source evaluation",
          "Historical argument construction"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 3: Individuals and Societies",
    "subject": "History",
    "level": "SL",
    "units": [
      {
        "title": "The Move to Global War",
        "assessmentCriteria": [
          "Analyze and evaluate primary and secondary sources",
          "Compare and contrast different perspectives on historical events",
          "Synthesize information to construct a coherent argument"
        ],
        "atlSkills": [
          "Critical thinking",
          "Information literacy",
          "Communication skills"
        ],
        "commandTerms": [
          "Analyze",
          "Evaluate",
          "Compare",
          "Contrast",
          "Discuss",
          "Examine"
        ],
        "globalContext": "Conflict and peace",
        "keyConcept": "Causation",
        "number": 1,
        "relatedConcepts": [
          "Perspective",
          "Significance",
          "Evidence"
        ],
        "topics": [
          "Japanese expansion in East Asia (1931-1941)",
          "German and Italian expansion (1933-1940)",
          "International responses to aggression"
        ]
      },
      {
        "title": "Authoritarian States",
        "assessmentCriteria": [
          "Demonstrate in-depth knowledge of authoritarian regimes",
          "Analyze the causes and consequences of authoritarian rule",
          "Evaluate historical interpretations of authoritarian leaders"
        ],
        "atlSkills": [
          "Critical thinking",
          "Research skills",
          "Communication skills"
        ],
        "commandTerms": [
          "Analyze",
          "Discuss",
          "Examine",
          "Evaluate",
          "To what extent",
          "Compare and contrast"
        ],
        "globalContext": "Power and governance",
        "keyConcept": "Change",
        "number": 2,
        "relatedConcepts": [
          "Ideology",
          "Legitimacy",
          "Resistance"
        ],
        "topics": [
          "Origins and nature of authoritarian states",
          "Establishment of authoritarian rule",
          "Domestic policies and their impact"
        ]
      },
      {
        "title": "Causes and Effects of Wars",
        "assessmentCriteria": [
          "Explain the complex causes and varied effects of specific wars",
          "Analyze the practices and impact of warfare",
          "Evaluate the significance of different factors in historical conflicts"
        ],
        "atlSkills": [
          "Critical thinking",
          "Information literacy",
          "Communication skills"
        ],
        "commandTerms": [
          "Analyze",
          "Discuss",
          "Examine",
          "Evaluate",
          "Assess",
          "Account for"
        ],
        "globalContext": "Conflict and peace",
        "keyConcept": "Causation",
        "number": 3,
        "relatedConcepts": [
          "Consequence",
          "Perspective",
          "Significance"
        ],
        "topics": [
          "Causes of war (economic, ideological, territorial)",
          "Practices of war (technology, tactics)",
          "Effects of war (social, economic, political)"
        ]
      },
      {
        "title": "Historical Investigation (Internal Assessment)",
        "assessmentCriteria": [
          "Formulate a focused historical question",
          "Conduct independent research using appropriate sources",
          "Critically evaluate sources and present a reasoned argument"
        ],
        "atlSkills": [
          "Research skills",
          "Critical thinking",
          "Self-management skills"
        ],
        "commandTerms": [
          "Analyze",
          "Evaluate",
          "Examine",
          "Discuss",
          "Assess",
          "Justify"
        ],
        "globalContext": "Identities and relationships",
        "keyConcept": "Perspective",
        "number": 4,
        "relatedConcepts": [
          "Evidence",
          "Methodology",
          "Significance"
        ],
        "topics": [
          "Student-chosen historical question",
          "Research methodology and source analysis",
          "Historical interpretation and argument construction"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 5: Mathematics",
    "subject": "Mathematics: Analysis and Approaches",
    "level": "HL",
    "units": [
      {
        "title": "Number and Algebra",
        "assessmentCriteria": [
          "A: Knowledge and understanding",
          "B: Investigating patterns",
          "C: Communication",
          "D: Use of mathematics in real-world contexts"
        ],
        "atlSkills": [
          "Thinking skills (critical thinking)",
          "Communication skills (notation, explanation)"
        ],
        "commandTerms": [
          "Calculate",
          "Determine",
          "Show",
          "Prove",
          "Solve",
          "Explain"
        ],
        "number": 1,
        "topics": [
          "Arithmetic/geometric sequences and series",
          "Financial applications",
          "Binomial theorem",
          "Proof by induction",
          "Complex numbers",
          "Matrices",
          "Logarithms",
          "Partial fractions"
        ]
      },
      {
        "title": "Functions",
        "assessmentCriteria": [
          "A: Knowledge and understanding",
          "B: Investigating patterns",
          "C: Communication",
          "D: Use of mathematics in real-world contexts"
        ],
        "atlSkills": [
          "Thinking skills (analysis, interpretation)",
          "Communication skills (graphing, representation)"
        ],
        "commandTerms": [
          "Sketch",
          "Find",
          "Determine",
          "Analyze",
          "Interpret",
          "Graph"
        ],
        "number": 2,
        "topics": [
          "Domain and range",
          "Inverse and composite functions",
          "Transformations of graphs",
          "Rational functions",
          "Exponential and logarithmic functions",
          "Trigonometric functions",
          "Polynomial functions",
          "Modulus function"
        ]
      },
      {
        "title": "Geometry and Trigonometry",
        "assessmentCriteria": [
          "A: Knowledge and understanding",
          "B: Investigating patterns",
          "C: Communication",
          "D: Use of mathematics in real-world contexts"
        ],
        "atlSkills": [
          "Thinking skills (spatial reasoning)",
          "Communication skills (diagrams, notation)"
        ],
        "commandTerms": [
          "Calculate",
          "Determine",
          "Show",
          "Prove",
          "Find",
          "Verify"
        ],
        "number": 3,
        "topics": [
          "3D geometry",
          "Vectors (lines, planes, products)",
          "Angles and distances",
          "Trigonometric identities",
          "Solving trigonometric equations",
          "Applications of trigonometry",
          "Circular functions"
        ]
      },
      {
        "title": "Statistics and Probability",
        "assessmentCriteria": [
          "A: Knowledge and understanding",
          "B: Investigating patterns",
          "C: Communication",
          "D: Use of mathematics in real-world contexts"
        ],
        "atlSkills": [
          "Thinking skills (data analysis, interpretation)",
          "Communication skills (presenting data, justifying)"
        ],
        "commandTerms": [
          "Calculate",
          "Determine",
          "Interpret",
          "Justify",
          "State",
          "Estimate"
        ],
        "number": 4,
        "topics": [
          "Descriptive statistics",
          "Bivariate data",
          "Probability (conditional, independent)",
          "Discrete random variables (binomial, Poisson)",
          "Continuous random variables (normal)",
          "Sampling and hypothesis testing"
        ]
      },
      {
        "title": "Calculus",
        "assessmentCriteria": [
          "A: Knowledge and understanding",
          "B: Investigating patterns",
          "C: Communication",
          "D: Use of mathematics in real-world contexts"
        ],
        "atlSkills": [
          "Thinking skills (logical reasoning, problem-solving)",
          "Self-management skills (organization, time)"
        ],
        "commandTerms": [
          "Differentiate",
          "Integrate",
          "Find",
          "Determine",
          "Solve",
          "Sketch"
        ],
        "number": 5,
        "topics": [
          "Limits and continuity",
          "Differentiation (rules, applications)",
          "Implicit differentiation",
          "Related rates",
          "Integration (methods, applications)",
          "Differential equations",
          "Maclaurin and Taylor series"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 5: Mathematics",
    "subject": "Mathematics: Analysis and Approaches",
    "level": "SL",
    "units": [
      {
        "title": "Number and algebra",
        "assessmentCriteria": [
          "Knowledge and understanding",
          "Problem-solving",
          "Communication and interpretation",
          "Reasoning and justification"
        ],
        "atlSkills": [
          "Thinking skills (critical thinking)",
          "Communication skills (presenting information)",
          "Self-management skills (organization)"
        ],
        "commandTerms": [
          "Calculate",
          "Determine",
          "Find",
          "Solve",
          "Show",
          "Justify"
        ],
        "number": 1,
        "topics": [
          "Sequences and series (arithmetic, geometric)",
          "Financial applications",
          "Exponents and logarithms",
          "Approximation and error",
          "Percentages, ratios, proportions",
          "Solving linear systems and inequalities",
          "Binomial expansion"
        ]
      },
      {
        "title": "Functions",
        "assessmentCriteria": [
          "Knowledge and understanding",
          "Problem-solving",
          "Communication and interpretation",
          "Technology"
        ],
        "atlSkills": [
          "Thinking skills (problem-solving)",
          "Communication skills (interpreting data)",
          "Research skills (information literacy)"
        ],
        "commandTerms": [
          "Sketch",
          "Graph",
          "Describe",
          "Interpret",
          "Analyse",
          "Determine"
        ],
        "number": 2,
        "topics": [
          "Function concept, domain, range",
          "Inverse and composite functions",
          "Linear, quadratic, cubic functions",
          "Rational, exponential, logarithmic functions",
          "Trigonometric functions",
          "Transformations of graphs",
          "Modelling with functions"
        ]
      },
      {
        "title": "Geometry and trigonometry",
        "assessmentCriteria": [
          "Knowledge and understanding",
          "Problem-solving",
          "Communication and interpretation",
          "Reasoning and justification"
        ],
        "atlSkills": [
          "Thinking skills (spatial reasoning)",
          "Communication skills (visual representation)",
          "Self-management skills (formula organization)"
        ],
        "commandTerms": [
          "Calculate",
          "Find",
          "Show",
          "Prove",
          "Determine",
          "Solve"
        ],
        "number": 3,
        "topics": [
          "Pythagorean theorem, distance, midpoint, gradient",
          "Equations of lines, parallel and perpendicular",
          "Angles, bearings, area of triangles",
          "Sine and cosine rules",
          "Radians, arc length, sector area",
          "Unit circle, trigonometric identities",
          "Solving trigonometric equations",
          "Basic 3D geometry"
        ]
      },
      {
        "title": "Probability and statistics",
        "assessmentCriteria": [
          "Knowledge and understanding",
          "Problem-solving",
          "Communication and interpretation",
          "Technology"
        ],
        "atlSkills": [
          "Thinking skills (data analysis)",
          "Communication skills (interpreting statistics)",
          "Research skills (data processing)"
        ],
        "commandTerms": [
          "Calculate",
          "Determine",
          "Interpret",
          "Describe",
          "Justify",
          "Analyse"
        ],
        "number": 4,
        "topics": [
          "Data collection, types, sampling",
          "Measures of central tendency and dispersion",
          "Frequency tables, graphs (histograms, box plots)",
          "Correlation, linear regression",
          "Probability (mutually exclusive, independent, conditional)",
          "Venn and tree diagrams",
          "Binomial distribution",
          "Normal distribution"
        ]
      },
      {
        "title": "Calculus",
        "assessmentCriteria": [
          "Knowledge and understanding",
          "Problem-solving",
          "Communication and interpretation",
          "Reasoning and justification"
        ],
        "atlSkills": [
          "Thinking skills (logical reasoning)",
          "Communication skills (explaining concepts)",
          "Self-management skills (perseverance)"
        ],
        "commandTerms": [
          "Differentiate",
          "Integrate",
          "Find",
          "Determine",
          "Show",
          "Justify"
        ],
        "number": 5,
        "topics": [
          "Limits (informal)",
          "Derivatives (rules, exponential, log, trig)",
          "Applications of differentiation (tangents, rates, optimization)",
          "Indefinite and definite integrals",
          "Fundamental theorem of calculus",
          "Applications of integration (area, volume of revolution)"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 5: Mathematics",
    "subject": "Mathematics: Applications and Interpretation",
    "level": "SL",
    "units": [
      {
        "title": "Number and algebra",
        "assessmentCriteria": [
          "Criterion A: Knowledge and understanding",
          "Criterion B: Investigating patterns",
          "Criterion C: Communication in mathematics",
          "Criterion D: Using mathematics in real-life contexts"
        ],
        "atlSkills": [
          "Thinking skills: Critical thinking",
          "Communication skills: Interpreting information"
        ],
        "commandTerms": [
          "Calculate",
          "Determine",
          "Explain",
          "Interpret",
          "Solve",
          "Justify"
        ],
        "number": 1,
        "topics": [
          "Scientific notation",
          "Approximations",
          "Percentages",
          "Financial applications",
          "Sequences and series",
          "Logarithms",
          "Matrices",
          "Graph theory"
        ]
      },
      {
        "title": "Functions",
        "assessmentCriteria": [
          "Criterion A: Knowledge and understanding",
          "Criterion B: Investigating patterns",
          "Criterion C: Communication in mathematics",
          "Criterion D: Using mathematics in real-life contexts"
        ],
        "atlSkills": [
          "Research skills: Identifying reliable sources",
          "Self-management skills: Organizing tasks"
        ],
        "commandTerms": [
          "Sketch",
          "Describe",
          "Find",
          "State",
          "Construct",
          "Model"
        ],
        "number": 2,
        "topics": [
          "Function concepts",
          "Domain and range",
          "Inverse and composite functions",
          "Linear, quadratic, exponential, logarithmic functions",
          "Trigonometric functions",
          "Modelling with functions",
          "Graph transformations"
        ]
      },
      {
        "title": "Geometry and trigonometry",
        "assessmentCriteria": [
          "Criterion A: Knowledge and understanding",
          "Criterion B: Investigating patterns",
          "Criterion C: Communication in mathematics",
          "Criterion D: Using mathematics in real-life contexts"
        ],
        "atlSkills": [
          "Thinking skills: Transferring skills",
          "Social skills: Collaborating with others"
        ],
        "commandTerms": [
          "Calculate",
          "Determine",
          "Show",
          "Illustrate",
          "Apply",
          "Verify"
        ],
        "number": 3,
        "topics": [
          "2D and 3D geometry",
          "Coordinate geometry",
          "Volumes and surface areas",
          "Angles of elevation/depression",
          "Sine and cosine rules",
          "Area of a triangle",
          "Voronoi diagrams"
        ]
      },
      {
        "title": "Statistics and probability",
        "assessmentCriteria": [
          "Criterion A: Knowledge and understanding",
          "Criterion B: Investigating patterns",
          "Criterion C: Communication in mathematics",
          "Criterion D: Using mathematics in real-life contexts"
        ],
        "atlSkills": [
          "Communication skills: Presenting information",
          "Thinking skills: Drawing conclusions"
        ],
        "commandTerms": [
          "Calculate",
          "Interpret",
          "Justify",
          "Estimate",
          "Compare",
          "Analyse"
        ],
        "number": 4,
        "topics": [
          "Data collection and types",
          "Sampling techniques",
          "Measures of central tendency and dispersion",
          "Data representation (histograms, box plots)",
          "Correlation and regression",
          "Probability (conditional, independent)",
          "Discrete and continuous random variables",
          "Binomial and normal distributions",
          "Hypothesis testing (chi-squared, t-test)"
        ]
      },
      {
        "title": "Calculus",
        "assessmentCriteria": [
          "Criterion A: Knowledge and understanding",
          "Criterion B: Investigating patterns",
          "Criterion C: Communication in mathematics",
          "Criterion D: Using mathematics in real-life contexts"
        ],
        "atlSkills": [
          "Self-management skills: Setting goals",
          "Thinking skills: Problem-solving"
        ],
        "commandTerms": [
          "Differentiate",
          "Integrate",
          "Find",
          "Determine",
          "Sketch",
          "Explain"
        ],
        "number": 5,
        "topics": [
          "Limits",
          "Differentiation (rules, applications)",
          "Rates of change",
          "Optimization",
          "Integration (indefinite, definite)",
          "Area under a curve",
          "Volume of revolution"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 4: Sciences",
    "subject": "Physics",
    "level": "HL",
    "units": [
      {
        "title": "Measurements and uncertainties",
        "assessmentCriteria": [
          "AO1",
          "AO2",
          "AO3",
          "AO4"
        ],
        "atlSkills": [
          "Thinking skills",
          "Research skills"
        ],
        "commandTerms": [
          "State",
          "Outline",
          "Determine",
          "Calculate"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Systems",
        "number": 1,
        "relatedConcepts": [
          "Uncertainty",
          "Measurement",
          "Data"
        ],
        "topics": [
          "SI units",
          "Uncertainties",
          "Errors",
          "Vectors",
          "Scalars"
        ]
      },
      {
        "title": "Mechanics",
        "assessmentCriteria": [
          "AO1",
          "AO2",
          "AO3",
          "AO4"
        ],
        "atlSkills": [
          "Thinking skills",
          "Communication skills"
        ],
        "commandTerms": [
          "Define",
          "Calculate",
          "Explain",
          "Derive",
          "Analyze"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Change",
        "number": 2,
        "relatedConcepts": [
          "Force",
          "Momentum",
          "Energy"
        ],
        "topics": [
          "Kinematics",
          "Dynamics",
          "Work",
          "Energy",
          "Power",
          "Momentum"
        ]
      },
      {
        "title": "Thermal physics",
        "assessmentCriteria": [
          "AO1",
          "AO2",
          "AO3"
        ],
        "atlSkills": [
          "Thinking skills",
          "Research skills"
        ],
        "commandTerms": [
          "Describe",
          "Explain",
          "Calculate",
          "Distinguish",
          "State"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Systems",
        "number": 3,
        "relatedConcepts": [
          "Temperature",
          "Heat",
          "Transformation"
        ],
        "topics": [
          "Temperature",
          "Heat",
          "Specific heat",
          "Ideal gases",
          "Kinetic model"
        ]
      },
      {
        "title": "Waves",
        "assessmentCriteria": [
          "AO1",
          "AO2",
          "AO3"
        ],
        "atlSkills": [
          "Thinking skills",
          "Communication skills"
        ],
        "commandTerms": [
          "Define",
          "Describe",
          "Explain",
          "Sketch",
          "Calculate"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Waves",
        "number": 4,
        "relatedConcepts": [
          "Wavelength",
          "Frequency",
          "Interaction"
        ],
        "topics": [
          "Oscillations",
          "Wave properties",
          "Superposition",
          "Standing waves",
          "Sound",
          "Light"
        ]
      },
      {
        "title": "Electricity and magnetism",
        "assessmentCriteria": [
          "AO1",
          "AO2",
          "AO3",
          "AO4"
        ],
        "atlSkills": [
          "Thinking skills",
          "Self-management skills"
        ],
        "commandTerms": [
          "State",
          "Calculate",
          "Draw",
          "Explain",
          "Analyze"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Fields",
        "number": 5,
        "relatedConcepts": [
          "Current",
          "Charge",
          "Interaction"
        ],
        "topics": [
          "Electric fields",
          "Current",
          "Resistance",
          "Circuits",
          "Magnetic fields",
          "Forces"
        ]
      },
      {
        "title": "Circular motion and gravitation",
        "assessmentCriteria": [
          "AO1",
          "AO2",
          "AO3"
        ],
        "atlSkills": [
          "Thinking skills",
          "Communication skills"
        ],
        "commandTerms": [
          "Derive",
          "Explain",
          "Calculate",
          "Describe",
          "Analyze"
        ],
        "globalContext": "Orientation in space and time",
        "keyConcept": "Fields",
        "number": 6,
        "relatedConcepts": [
          "Force",
          "Interaction",
          "Systems"
        ],
        "topics": [
          "Circular motion",
          "Centripetal force",
          "Newton's law of gravitation",
          "Orbital motion"
        ]
      },
      {
        "title": "Atomic, nuclear and particle physics",
        "assessmentCriteria": [
          "AO1",
          "AO2",
          "AO3"
        ],
        "atlSkills": [
          "Thinking skills",
          "Research skills"
        ],
        "commandTerms": [
          "Describe",
          "Explain",
          "State",
          "Calculate",
          "Outline"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Structure",
        "number": 7,
        "relatedConcepts": [
          "Transformation",
          "Energy",
          "Models"
        ],
        "topics": [
          "Discrete energy",
          "Radioactivity",
          "Half-life",
          "Nuclear reactions",
          "Standard model"
        ]
      },
      {
        "title": "Energy production",
        "assessmentCriteria": [
          "AO1",
          "AO2",
          "AO3"
        ],
        "atlSkills": [
          "Thinking skills",
          "Social skills"
        ],
        "commandTerms": [
          "Outline",
          "Describe",
          "Discuss",
          "Evaluate",
          "Compare"
        ],
        "globalContext": "Globalization and sustainability",
        "keyConcept": "Energy",
        "number": 8,
        "relatedConcepts": [
          "Transformation",
          "Efficiency",
          "Systems"
        ],
        "topics": [
          "Energy sources",
          "Fossil fuels",
          "Nuclear power",
          "Solar",
          "Hydro",
          "Wind"
        ]
      },
      {
        "title": "Wave phenomena (AHL)",
        "assessmentCriteria": [
          "AO1",
          "AO2",
          "AO3"
        ],
        "atlSkills": [
          "Thinking skills",
          "Research skills"
        ],
        "commandTerms": [
          "Explain",
          "Derive",
          "Describe",
          "Analyze",
          "Distinguish"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Waves",
        "number": 9,
        "relatedConcepts": [
          "Interaction",
          "Resolution",
          "Pattern"
        ],
        "topics": [
          "Diffraction",
          "Interference",
          "Thin films",
          "Resolution",
          "Doppler effect",
          "Polarization"
        ]
      },
      {
        "title": "Fields (AHL)",
        "assessmentCriteria": [
          "AO1",
          "AO2",
          "AO3"
        ],
        "atlSkills": [
          "Thinking skills",
          "Communication skills"
        ],
        "commandTerms": [
          "Define",
          "Derive",
          "Sketch",
          "Explain",
          "Calculate"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Fields",
        "number": 10,
        "relatedConcepts": [
          "Potential",
          "Interaction",
          "Systems"
        ],
        "topics": [
          "Gravitational fields",
          "Electric fields",
          "Electric potential",
          "Equipotentials",
          "Magnetic fields"
        ]
      },
      {
        "title": "Electromagnetic induction (AHL)",
        "assessmentCriteria": [
          "AO1",
          "AO2",
          "AO3"
        ],
        "atlSkills": [
          "Thinking skills",
          "Self-management skills"
        ],
        "commandTerms": [
          "State",
          "Explain",
          "Calculate",
          "Describe",
          "Predict",
          "Analyze"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Transformation",
        "number": 11,
        "relatedConcepts": [
          "Energy",
          "Interaction",
          "Systems"
        ],
        "topics": [
          "Magnetic flux",
          "Faraday's law",
          "Lenz's law",
          "Transformers",
          "AC generators"
        ]
      },
      {
        "title": "Quantum and nuclear physics (AHL)",
        "assessmentCriteria": [
          "AO1",
          "AO2",
          "AO3"
        ],
        "atlSkills": [
          "Thinking skills",
          "Research skills"
        ],
        "commandTerms": [
          "Describe",
          "Explain",
          "Outline",
          "Calculate",
          "Discuss",
          "Evaluate"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Models",
        "number": 12,
        "relatedConcepts": [
          "Structure",
          "Transformation",
          "Uncertainty"
        ],
        "topics": [
          "Photoelectric effect",
          "Wave-particle duality",
          "De Broglie",
          "Schrödinger model",
          "Tunnelling",
          "Nuclear energy levels"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 4: Sciences",
    "subject": "Physics",
    "level": "SL",
    "units": [
      {
        "title": "Measurements and uncertainties",
        "assessmentCriteria": [
          "Knowledge and understanding",
          "Investigating",
          "Communicating",
          "Thinking critically"
        ],
        "atlSkills": [
          "Information literacy",
          "Critical thinking",
          "Self-management"
        ],
        "commandTerms": [
          "State",
          "Outline",
          "Describe",
          "Explain",
          "Determine",
          "Calculate"
        ],
        "number": 1,
        "topics": [
          "Measurement in physics",
          "Uncertainties and errors",
          "Vectors and scalars"
        ]
      },
      {
        "title": "Mechanics",
        "assessmentCriteria": [
          "Knowledge and understanding",
          "Investigating",
          "Communicating",
          "Thinking critically"
        ],
        "atlSkills": [
          "Critical thinking",
          "Transfer skills",
          "Communication skills"
        ],
        "commandTerms": [
          "Define",
          "Draw",
          "Sketch",
          "Solve",
          "Derive",
          "Analyse"
        ],
        "number": 2,
        "topics": [
          "Kinematics",
          "Dynamics",
          "Work, energy and power",
          "Momentum and impulse"
        ]
      },
      {
        "title": "Thermal physics",
        "assessmentCriteria": [
          "Knowledge and understanding",
          "Investigating",
          "Communicating",
          "Thinking critically"
        ],
        "atlSkills": [
          "Research skills",
          "Thinking skills",
          "Communication skills"
        ],
        "commandTerms": [
          "State",
          "Describe",
          "Explain",
          "Distinguish",
          "Calculate",
          "Predict"
        ],
        "number": 3,
        "topics": [
          "Thermal concepts",
          "Modelling a gas"
        ]
      },
      {
        "title": "Waves",
        "assessmentCriteria": [
          "Knowledge and understanding",
          "Investigating",
          "Communicating",
          "Thinking critically"
        ],
        "atlSkills": [
          "Critical thinking",
          "Creative thinking",
          "Collaboration skills"
        ],
        "commandTerms": [
          "Define",
          "Draw",
          "Sketch",
          "Explain",
          "Solve",
          "Deduce"
        ],
        "number": 4,
        "topics": [
          "Oscillations",
          "Travelling waves",
          "Wave characteristics",
          "Wave behaviour",
          "Standing waves"
        ]
      },
      {
        "title": "Electricity and magnetism",
        "assessmentCriteria": [
          "Knowledge and understanding",
          "Investigating",
          "Communicating",
          "Thinking critically"
        ],
        "atlSkills": [
          "Information literacy",
          "Critical thinking",
          "Self-management"
        ],
        "commandTerms": [
          "State",
          "Draw",
          "Describe",
          "Explain",
          "Calculate",
          "Determine"
        ],
        "number": 5,
        "topics": [
          "Electric fields",
          "Heating effect of electric currents",
          "Electric circuits",
          "Magnetic effects of electric currents"
        ]
      },
      {
        "title": "Circular motion and gravitation",
        "assessmentCriteria": [
          "Knowledge and understanding",
          "Investigating",
          "Communicating",
          "Thinking critically"
        ],
        "atlSkills": [
          "Thinking skills",
          "Communication skills",
          "Research skills"
        ],
        "commandTerms": [
          "Define",
          "Derive",
          "Explain",
          "Solve",
          "Deduce",
          "Outline"
        ],
        "number": 6,
        "topics": [
          "Circular motion",
          "Newton's law of gravitation"
        ]
      },
      {
        "title": "Atomic, nuclear and particle physics",
        "assessmentCriteria": [
          "Knowledge and understanding",
          "Investigating",
          "Communicating",
          "Thinking critically"
        ],
        "atlSkills": [
          "Critical thinking",
          "Information literacy",
          "Communication skills"
        ],
        "commandTerms": [
          "State",
          "Describe",
          "Explain",
          "Outline",
          "Distinguish",
          "Discuss"
        ],
        "number": 7,
        "topics": [
          "Discrete energy and radioactivity",
          "Nuclear reactions",
          "The structure of matter"
        ]
      },
      {
        "title": "Energy production",
        "assessmentCriteria": [
          "Knowledge and understanding",
          "Investigating",
          "Communicating",
          "Thinking critically"
        ],
        "atlSkills": [
          "Critical thinking",
          "Research skills",
          "Communication skills"
        ],
        "commandTerms": [
          "State",
          "Describe",
          "Explain",
          "Compare",
          "Discuss",
          "Evaluate"
        ],
        "number": 8,
        "topics": [
          "Energy sources",
          "Thermal energy transfer"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 3: Individuals and Societies",
    "subject": "Psychology",
    "level": "SL",
    "units": [
      {
        "title": "Biological Approach to Behaviour",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Thinking skills",
          "Communication skills",
          "Self-management skills"
        ],
        "commandTerms": [
          "Describe",
          "Explain",
          "Evaluate",
          "Discuss",
          "Analyse"
        ],
        "number": 1,
        "topics": [
          "Brain and behaviour",
          "Hormones and pheromones",
          "Genetics and behaviour",
          "Evolutionary explanations"
        ]
      },
      {
        "title": "Cognitive Approach to Behaviour",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Research skills",
          "Thinking skills",
          "Communication skills"
        ],
        "commandTerms": [
          "Outline",
          "Explain",
          "Evaluate",
          "Compare",
          "Contrast",
          "Discuss"
        ],
        "number": 2,
        "topics": [
          "Cognitive processing",
          "Reliability of cognitive processes",
          "Emotion and cognition"
        ]
      },
      {
        "title": "Sociocultural Approach to Behaviour",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Social skills",
          "Communication skills",
          "Thinking skills"
        ],
        "commandTerms": [
          "Describe",
          "Explain",
          "Evaluate",
          "Discuss",
          "Analyse",
          "Examine"
        ],
        "number": 3,
        "topics": [
          "Social identity",
          "Social cognition",
          "Cultural influences"
        ]
      },
      {
        "title": "Optional Topic: Abnormal Psychology",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Thinking skills",
          "Research skills",
          "Communication skills"
        ],
        "commandTerms": [
          "Outline",
          "Explain",
          "Evaluate",
          "Discuss",
          "Analyse",
          "To what extent"
        ],
        "number": 4,
        "topics": [
          "Factors influencing diagnosis",
          "Etiologies of abnormal behaviour",
          "Treatment of disorders"
        ]
      },
      {
        "title": "Internal Assessment: Experimental Study",
        "assessmentCriteria": [
          "A",
          "B",
          "C",
          "D"
        ],
        "atlSkills": [
          "Research skills",
          "Thinking skills",
          "Self-management skills"
        ],
        "commandTerms": [
          "Design",
          "Justify",
          "Analyse",
          "Evaluate",
          "Describe",
          "Explain"
        ],
        "number": 5,
        "topics": [
          "Research methods",
          "Ethical considerations",
          "Data analysis",
          "Reporting"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 2: Language Acquisition",
    "subject": "Spanish B",
    "level": "SL",
    "units": [
      {
        "title": "Identities",
        "assessmentCriteria": [
          "Understanding written and spoken text",
          "Producing written and spoken text",
          "Engaging in spoken and written interaction",
          "Language range, accuracy, and coherence"
        ],
        "atlSkills": [
          "Communication: Exchanging thoughts",
          "Social: Collaborating",
          "Thinking: Critical thinking"
        ],
        "commandTerms": [
          "Describe",
          "Explain",
          "Compare",
          "Justify",
          "Identify"
        ],
        "globalContext": "",
        "keyConcept": "",
        "number": 1,
        "relatedConcepts": [],
        "topics": [
          "Lifestyles",
          "Health and well-being",
          "Beliefs and values",
          "Subcultures",
          "Language and identity"
        ]
      },
      {
        "title": "Experiences",
        "assessmentCriteria": [
          "Understanding written and spoken text",
          "Producing written and spoken text",
          "Engaging in spoken and written interaction",
          "Language range, accuracy, and coherence"
        ],
        "atlSkills": [
          "Communication: Interpreting messages",
          "Self-management: Organization",
          "Research: Information literacy"
        ],
        "commandTerms": [
          "Outline",
          "Present",
          "Summarize",
          "Discuss",
          "Analyse"
        ],
        "globalContext": "",
        "keyConcept": "",
        "number": 2,
        "relatedConcepts": [],
        "topics": [
          "Daily routine",
          "Leisure",
          "Holidays and travel",
          "Life stories",
          "Rites of passage",
          "Customs and traditions",
          "Migration"
        ]
      },
      {
        "title": "Human ingenuity",
        "assessmentCriteria": [
          "Understanding written and spoken text",
          "Producing written and spoken text",
          "Engaging in spoken and written interaction",
          "Language range, accuracy, and coherence"
        ],
        "atlSkills": [
          "Thinking: Creative thinking",
          "Communication: Negotiating meaning",
          "Research: Media literacy"
        ],
        "commandTerms": [
          "Explain",
          "Evaluate",
          "Synthesize",
          "Describe",
          "Compare"
        ],
        "globalContext": "",
        "keyConcept": "",
        "number": 3,
        "relatedConcepts": [],
        "topics": [
          "Entertainment",
          "Artistic expression",
          "Communication and media",
          "Technology",
          "Scientific innovation"
        ]
      },
      {
        "title": "Social organization",
        "assessmentCriteria": [
          "Understanding written and spoken text",
          "Producing written and spoken text",
          "Engaging in spoken and written interaction",
          "Language range, accuracy, and coherence"
        ],
        "atlSkills": [
          "Social: Empathy",
          "Thinking: Ethical thinking",
          "Communication: Presenting ideas"
        ],
        "commandTerms": [
          "Discuss",
          "Justify",
          "Analyse",
          "Identify",
          "Outline"
        ],
        "globalContext": "",
        "keyConcept": "",
        "number": 4,
        "relatedConcepts": [],
        "topics": [
          "Social relationships",
          "Community",
          "Public order",
          "Education",
          "The world of work",
          "The justice system",
          "Politics",
          "Human rights",
          "Equality",
          "Ethics",
          "Globalization"
        ]
      },
      {
        "title": "Sharing the planet",
        "assessmentCriteria": [
          "Understanding written and spoken text",
          "Producing written and spoken text",
          "Engaging in spoken and written interaction",
          "Language range, accuracy, and coherence"
        ],
        "atlSkills": [
          "Thinking: Critical thinking",
          "Research: Formulating questions",
          "Self-management: Reflection"
        ],
        "commandTerms": [
          "Evaluate",
          "Synthesize",
          "Explain",
          "Compare",
          "Describe"
        ],
        "globalContext": "",
        "keyConcept": "",
        "number": 5,
        "relatedConcepts": [],
        "topics": [
          "Environment",
          "Human rights",
          "Peace and conflict",
          "Equality",
          "Globalization",
          "Ethics",
          "Urban and rural environment"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 6: The Arts",
    "subject": "Theatre",
    "level": "SL",
    "units": [
      {
        "title": "Theatre in Context: Research Presentation",
        "assessmentCriteria": [
          "Criterion A: Research and understanding of context",
          "Criterion B: Application of research to practice",
          "Criterion C: Presentation of research"
        ],
        "atlSkills": [
          "Research skills",
          "Communication skills",
          "Critical thinking skills"
        ],
        "commandTerms": [
          "Analyze",
          "Explain",
          "Research",
          "Interpret",
          "Evaluate",
          "Present"
        ],
        "number": 1,
        "topics": [
          "Researching theatre traditions and styles",
          "Understanding cultural and historical contexts",
          "Exploring practitioners and theories",
          "Analyzing performance conventions",
          "Applying research to practical theatre work"
        ]
      },
      {
        "title": "Theatre Processes: Process Portfolio",
        "assessmentCriteria": [
          "Criterion A: Exploration of theatre practices",
          "Criterion B: Application of theatre practices",
          "Criterion C: Reflection on the creative process"
        ],
        "atlSkills": [
          "Self-management skills",
          "Creative thinking skills",
          "Social skills"
        ],
        "commandTerms": [
          "Explore",
          "Experiment",
          "Reflect",
          "Document",
          "Justify",
          "Analyze"
        ],
        "number": 2,
        "topics": [
          "Exploring theatre practices",
          "Experimentation with theatrical elements",
          "Collaboration in theatre-making",
          "Reflection on the creative process",
          "Documentation of practical work"
        ]
      },
      {
        "title": "Presenting Theatre: Performance",
        "assessmentCriteria": [
          "Criterion A: Artistic intention and realization",
          "Criterion B: Performance skills",
          "Criterion C: Impact on audience"
        ],
        "atlSkills": [
          "Communication skills",
          "Creative thinking skills",
          "Social skills"
        ],
        "commandTerms": [
          "Create",
          "Perform",
          "Devise",
          "Interpret",
          "Realize",
          "Present"
        ],
        "number": 3,
        "topics": [
          "Devising and creating original theatre",
          "Developing performance skills",
          "Directing and staging",
          "Designing theatrical elements",
          "Engaging with an audience",
          "Interpreting stimulus and theatrical conventions"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Core",
    "subject": "Theory of Knowledge",
    "units": [
      {
        "title": "Knowledge and the knower",
        "assessmentCriteria": [
          "Understanding the nature of knowledge and the knower's role",
          "Exploring personal and shared knowledge"
        ],
        "atlSkills": [
          "Critical thinking",
          "Self-management (reflection)",
          "Communication (articulation)"
        ],
        "commandTerms": [
          "Analyze",
          "Discuss",
          "Evaluate",
          "Explain",
          "Justify",
          "Explore"
        ],
        "number": 1,
        "topics": [
          "Personal knowledge",
          "Shared knowledge",
          "Perspectives",
          "Certainty",
          "Culture",
          "Values",
          "Responsibility",
          "Beliefs"
        ]
      },
      {
        "title": "Knowledge and technology",
        "assessmentCriteria": [
          "Exploring the relationship between knowledge and technology",
          "Evaluating its implications"
        ],
        "atlSkills": [
          "Information literacy",
          "Research skills",
          "Critical thinking"
        ],
        "commandTerms": [
          "Examine",
          "Compare",
          "Contrast",
          "Discuss",
          "Evaluate",
          "Investigate"
        ],
        "number": 2,
        "topics": [
          "Impact of technology on knowledge",
          "AI",
          "Digital ethics",
          "Information overload",
          "Truth",
          "Algorithms"
        ]
      },
      {
        "title": "Knowledge and language",
        "assessmentCriteria": [
          "Analyzing language's influence on knowledge",
          "Interpreting linguistic structures"
        ],
        "atlSkills": [
          "Communication skills",
          "Thinking skills (interpretation)",
          "Social skills (perspective-taking)"
        ],
        "commandTerms": [
          "Analyze",
          "Explain",
          "Interpret",
          "Discuss",
          "Evaluate",
          "Distinguish"
        ],
        "number": 3,
        "topics": [
          "Role of language in shaping knowledge",
          "Meaning",
          "Translation",
          "Rhetoric",
          "Communication",
          "Power"
        ]
      },
      {
        "title": "History",
        "assessmentCriteria": [
          "Understanding knowledge in history",
          "Evaluating historical claims and methods"
        ],
        "atlSkills": [
          "Research skills",
          "Critical thinking",
          "Communication (argumentation)"
        ],
        "commandTerms": [
          "Analyze",
          "Evaluate",
          "Discuss",
          "Explain",
          "Justify",
          "Interpret"
        ],
        "number": 4,
        "topics": [
          "Nature of historical knowledge",
          "Evidence",
          "Interpretation",
          "Bias",
          "Causation",
          "Historical methods",
          "Narratives"
        ]
      },
      {
        "title": "Human sciences",
        "assessmentCriteria": [
          "Understanding knowledge in human sciences",
          "Examining methodologies and ethical considerations"
        ],
        "atlSkills": [
          "Thinking skills (analysis)",
          "Research skills",
          "Communication (data interpretation)"
        ],
        "commandTerms": [
          "Examine",
          "Compare",
          "Contrast",
          "Discuss",
          "Evaluate",
          "Explain"
        ],
        "number": 5,
        "topics": [
          "Methods",
          "Objectivity",
          "Prediction",
          "Free will",
          "Ethics",
          "Models",
          "Data",
          "Generalizations"
        ]
      },
      {
        "title": "Natural sciences",
        "assessmentCriteria": [
          "Understanding knowledge in natural sciences",
          "Evaluating scientific claims and methods"
        ],
        "atlSkills": [
          "Thinking skills (problem-solving)",
          "Research skills",
          "Critical thinking"
        ],
        "commandTerms": [
          "Analyze",
          "Evaluate",
          "Justify",
          "Explain",
          "Discuss",
          "Predict"
        ],
        "number": 6,
        "topics": [
          "Scientific method",
          "Observation",
          "Experimentation",
          "Theories",
          "Paradigms",
          "Ethics",
          "Evidence",
          "Falsification"
        ]
      },
      {
        "title": "Arts",
        "assessmentCriteria": [
          "Understanding knowledge in the arts",
          "Exploring artistic expression and interpretation"
        ],
        "atlSkills": [
          "Communication skills (expression)",
          "Thinking skills (interpretation)",
          "Self-management (reflection)"
        ],
        "commandTerms": [
          "Explore",
          "Interpret",
          "Discuss",
          "Analyze",
          "Evaluate",
          "Describe"
        ],
        "number": 7,
        "topics": [
          "Nature of art",
          "Interpretation",
          "Emotion",
          "Creativity",
          "Aesthetic judgment",
          "Meaning",
          "Representation"
        ]
      },
      {
        "title": "Mathematics",
        "assessmentCriteria": [
          "Understanding knowledge in mathematics",
          "Evaluating mathematical reasoning and certainty"
        ],
        "atlSkills": [
          "Thinking skills (logic)",
          "Communication skills (precision)",
          "Self-management (perseverance)"
        ],
        "commandTerms": [
          "Justify",
          "Explain",
          "Analyze",
          "Discuss",
          "Evaluate",
          "Prove"
        ],
        "number": 8,
        "topics": [
          "Nature of mathematical knowledge",
          "Proof",
          "Certainty",
          "Abstraction",
          "Application",
          "Models",
          "Intuition"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "DP",
    "gradeFrom": 11,
    "gradeTo": 12,
    "group": "Group 6: The Arts",
    "subject": "Visual Arts",
    "level": "SL",
    "units": [
      {
        "title": "Exploring Visual Arts in Context",
        "assessmentCriteria": [
          "Criterion A: Comparative Study",
          "Criterion A: Process Portfolio"
        ],
        "atlSkills": [
          "Research skills",
          "Critical thinking",
          "Information literacy"
        ],
        "commandTerms": [
          "Analyze",
          "Compare",
          "Discuss",
          "Explain",
          "Interpret",
          "Evaluate"
        ],
        "globalContext": "Personal and cultural expression",
        "keyConcept": "Culture",
        "number": 1,
        "relatedConcepts": [
          "Aesthetics",
          "Interpretation",
          "Representation"
        ],
        "topics": [
          "Art history",
          "Cultural contexts",
          "Global art",
          "Contemporary practices",
          "Artist influences"
        ]
      },
      {
        "title": "Developing Visual Arts Methods and Practice",
        "assessmentCriteria": [
          "Criterion B: Process Portfolio",
          "Criterion B: Exhibition"
        ],
        "atlSkills": [
          "Creative thinking",
          "Self-management",
          "Transfer skills"
        ],
        "commandTerms": [
          "Create",
          "Develop",
          "Experiment",
          "Explore",
          "Investigate",
          "Refine"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Creativity",
        "number": 2,
        "relatedConcepts": [
          "Materials",
          "Technique",
          "Innovation"
        ],
        "topics": [
          "Experimentation with media",
          "Techniques and processes",
          "Skill development",
          "Material exploration",
          "Artistic intentions"
        ]
      },
      {
        "title": "Presenting and Reflecting on Visual Arts",
        "assessmentCriteria": [
          "Criterion C: Exhibition",
          "Criterion D: Process Portfolio"
        ],
        "atlSkills": [
          "Communication skills",
          "Reflection skills",
          "Self-management"
        ],
        "commandTerms": [
          "Justify",
          "Present",
          "Reflect",
          "Select",
          "Evaluate",
          "Articulate"
        ],
        "globalContext": "Identities and relationships",
        "keyConcept": "Communication",
        "number": 3,
        "relatedConcepts": [
          "Audience",
          "Message",
          "Expression"
        ],
        "topics": [
          "Curation",
          "Presentation techniques",
          "Artist statements",
          "Critical reflection",
          "Evaluation of own work"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "MYP",
    "gradeFrom": 9,
    "gradeTo": 10,
    "group": "Sciences",
    "subject": "Biology",
    "units": [
      {
        "title": "Cells and Life Processes",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Information literacy",
          "Critical thinking"
        ],
        "commandTerms": [
          "Describe",
          "Explain",
          "Identify",
          "State",
          "Outline",
          "Analyze"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Change",
        "number": 1,
        "relatedConcepts": [
          "Systems",
          "Form",
          "Function"
        ],
        "topics": [
          "Cell structure",
          "Cell division",
          "Photosynthesis",
          "Respiration"
        ]
      },
      {
        "title": "Genetics and Heredity",
        "assessmentCriteria": [
          "A",
          "C",
          "D"
        ],
        "atlSkills": [
          "Communication",
          "Collaboration"
        ],
        "commandTerms": [
          "Define",
          "Illustrate",
          "Compare",
          "Contrast",
          "Justify",
          "Evaluate"
        ],
        "globalContext": "Identities and relationships",
        "keyConcept": "Relationships",
        "number": 2,
        "relatedConcepts": [
          "Models",
          "Patterns",
          "Development"
        ],
        "topics": [
          "DNA structure",
          "Inheritance",
          "Genetic engineering",
          "Variation"
        ]
      },
      {
        "title": "Ecosystems and Sustainability",
        "assessmentCriteria": [
          "A",
          "B",
          "D"
        ],
        "atlSkills": [
          "Transfer",
          "Research"
        ],
        "commandTerms": [
          "Predict",
          "Propose",
          "Discuss",
          "Interpret",
          "Formulate",
          "Design"
        ],
        "globalContext": "Globalization and sustainability",
        "keyConcept": "Environment",
        "number": 3,
        "relatedConcepts": [
          "Causality",
          "Interdependence",
          "Balance"
        ],
        "topics": [
          "Food webs",
          "Biogeochemical cycles",
          "Biodiversity",
          "Conservation"
        ]
      },
      {
        "title": "Human Physiology",
        "assessmentCriteria": [
          "A",
          "B",
          "C"
        ],
        "atlSkills": [
          "Self-management",
          "Critical thinking"
        ],
        "commandTerms": [
          "Outline",
          "Explain",
          "Describe",
          "Analyze",
          "Synthesize",
          "Justify"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Systems",
        "number": 4,
        "relatedConcepts": [
          "Function",
          "Interaction",
          "Adaptation"
        ],
        "topics": [
          "Digestive system",
          "Circulatory system",
          "Nervous system",
          "Immune system"
        ]
      },
      {
        "title": "Evolution and Classification",
        "assessmentCriteria": [
          "A",
          "C",
          "D"
        ],
        "atlSkills": [
          "Information literacy",
          "Critical thinking"
        ],
        "commandTerms": [
          "Define",
          "Compare",
          "Contrast",
          "Discuss",
          "Evaluate",
          "Argue"
        ],
        "globalContext": "Orientations in space and time",
        "keyConcept": "Change",
        "number": 5,
        "relatedConcepts": [
          "Diversity",
          "Adaptation",
          "Transformation"
        ],
        "topics": [
          "Natural selection",
          "Speciation",
          "Classification",
          "Fossil record"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "MYP",
    "gradeFrom": 9,
    "gradeTo": 10,
    "group": "Sciences",
    "subject": "Chemistry",
    "units": [
      {
        "title": "Matter and its Properties",
        "assessmentCriteria": [
          "A: Knowing and understanding",
          "B: Inquiring and designing"
        ],
        "atlSkills": [
          "Information literacy",
          "Critical thinking"
        ],
        "commandTerms": [
          "Define",
          "Describe",
          "State",
          "Identify",
          "Outline",
          "Explain"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Change",
        "number": 1,
        "relatedConcepts": [
          "Form",
          "Function",
          "Transformation"
        ],
        "topics": [
          "States of matter",
          "Mixtures and pure substances",
          "Physical and chemical changes"
        ]
      },
      {
        "title": "Atomic Structure and Periodicity",
        "assessmentCriteria": [
          "A: Knowing and understanding",
          "C: Processing and evaluating"
        ],
        "atlSkills": [
          "Communication",
          "Research"
        ],
        "commandTerms": [
          "Analyse",
          "Compare",
          "Contrast",
          "Distinguish",
          "Justify",
          "Predict"
        ],
        "globalContext": "Globalisation and sustainability",
        "keyConcept": "Systems",
        "number": 2,
        "relatedConcepts": [
          "Models",
          "Patterns",
          "Structure"
        ],
        "topics": [
          "Atomic models",
          "Subatomic particles",
          "Periodic table trends"
        ]
      },
      {
        "title": "Chemical Bonding and Reactions",
        "assessmentCriteria": [
          "B: Inquiring and designing",
          "D: Reflecting on the impacts of science"
        ],
        "atlSkills": [
          "Collaboration",
          "Creative thinking"
        ],
        "commandTerms": [
          "Construct",
          "Design",
          "Evaluate",
          "Formulate",
          "Interpret",
          "Suggest"
        ],
        "globalContext": "Identities and relationships",
        "keyConcept": "Relationships",
        "number": 3,
        "relatedConcepts": [
          "Interaction",
          "Causality",
          "Energy"
        ],
        "topics": [
          "Ionic and covalent bonds",
          "Types of reactions",
          "Balancing equations"
        ]
      },
      {
        "title": "Stoichiometry and Chemical Calculations",
        "assessmentCriteria": [
          "A: Knowing and understanding",
          "C: Processing and evaluating"
        ],
        "atlSkills": [
          "Critical thinking",
          "Transfer"
        ],
        "commandTerms": [
          "Calculate",
          "Determine",
          "Estimate",
          "Solve",
          "Show",
          "Justify"
        ],
        "globalContext": "Fairness and development",
        "keyConcept": "Logic",
        "number": 4,
        "relatedConcepts": [
          "Quantity",
          "Evidence",
          "Measurement"
        ],
        "topics": [
          "Mole concept",
          "Molar mass",
          "Reaction stoichiometry"
        ]
      },
      {
        "title": "Acids, Bases and Salts",
        "assessmentCriteria": [
          "B: Inquiring and designing",
          "D: Reflecting on the impacts of science"
        ],
        "atlSkills": [
          "Self-management",
          "Information literacy"
        ],
        "commandTerms": [
          "Classify",
          "Describe",
          "Explain",
          "Investigate",
          "Propose",
          "Discuss"
        ],
        "globalContext": "Personal and cultural expression",
        "keyConcept": "Balance",
        "number": 5,
        "relatedConcepts": [
          "Equilibrium",
          "Purity",
          "Interaction"
        ],
        "topics": [
          "Properties of acids and bases",
          "pH scale",
          "Neutralization reactions"
        ]
      },
      {
        "title": "Organic Chemistry Basics",
        "assessmentCriteria": [
          "A: Knowing and understanding",
          "C: Processing and evaluating"
        ],
        "atlSkills": [
          "Communication",
          "Critical thinking"
        ],
        "commandTerms": [
          "Name",
          "Draw",
          "Identify",
          "Explain",
          "Compare",
          "Predict"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Connections",
        "number": 6,
        "relatedConcepts": [
          "Structure",
          "Function",
          "Synthesis"
        ],
        "topics": [
          "Hydrocarbons",
          "Functional groups",
          "Polymers"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "MYP",
    "gradeFrom": 6,
    "gradeTo": 10,
    "group": "Design",
    "subject": "Design",
    "units": [
      {
        "title": "Inquiring and Analyzing",
        "assessmentCriteria": [
          "Criterion A: Inquiring and Analyzing"
        ],
        "atlSkills": [
          "Research",
          "Critical thinking"
        ],
        "commandTerms": [
          "Identify",
          "Explain",
          "Analyze",
          "Outline"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Change",
        "number": 1,
        "relatedConcepts": [
          "Needs",
          "Function",
          "Innovation"
        ],
        "topics": []
      },
      {
        "title": "Developing Ideas",
        "assessmentCriteria": [
          "Criterion B: Developing Ideas"
        ],
        "atlSkills": [
          "Creative thinking",
          "Communication"
        ],
        "commandTerms": [
          "Develop",
          "Justify",
          "Propose",
          "Describe"
        ],
        "globalContext": "Personal and cultural expression",
        "keyConcept": "Creativity",
        "number": 2,
        "relatedConcepts": [
          "Form",
          "Solutions",
          "Innovation"
        ],
        "topics": []
      },
      {
        "title": "Creating the Solution",
        "assessmentCriteria": [
          "Criterion C: Creating the Solution"
        ],
        "atlSkills": [
          "Self-management",
          "Thinking"
        ],
        "commandTerms": [
          "Construct",
          "Apply",
          "Demonstrate",
          "Create"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Development",
        "number": 3,
        "relatedConcepts": [
          "Resources",
          "Systems",
          "Materials"
        ],
        "topics": []
      },
      {
        "title": "Evaluating",
        "assessmentCriteria": [
          "Criterion D: Evaluating"
        ],
        "atlSkills": [
          "Critical thinking",
          "Reflection"
        ],
        "commandTerms": [
          "Evaluate",
          "Justify",
          "Explain",
          "Suggest"
        ],
        "globalContext": "Globalisation and sustainability",
        "keyConcept": "Perspective",
        "number": 4,
        "relatedConcepts": [
          "Evaluation",
          "Impact",
          "Feedback"
        ],
        "topics": []
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "MYP",
    "gradeFrom": 6,
    "gradeTo": 10,
    "group": "Language and Literature",
    "subject": "English Language and Literature",
    "units": [
      {
        "title": "Exploring Narratives",
        "assessmentCriteria": [
          "A: Analysing",
          "B: Organizing",
          "C: Producing text"
        ],
        "atlSkills": [
          "Communication skills",
          "Thinking skills: Critical thinking"
        ],
        "commandTerms": [
          "Identify",
          "Describe",
          "Analyze",
          "Explain",
          "Interpret"
        ],
        "globalContext": "Personal and cultural expression",
        "keyConcept": "Communication",
        "number": 1,
        "relatedConcepts": [
          "Genre",
          "Story",
          "Audience"
        ],
        "topics": [
          "Short stories",
          "Novels",
          "Character development"
        ]
      },
      {
        "title": "Persuasion and Media",
        "assessmentCriteria": [
          "A: Analysing",
          "C: Producing text",
          "D: Using language"
        ],
        "atlSkills": [
          "Thinking skills: Critical thinking",
          "Research skills"
        ],
        "commandTerms": [
          "Analyze",
          "Evaluate",
          "Justify",
          "Present",
          "Discuss"
        ],
        "globalContext": "Globalization and sustainability",
        "keyConcept": "Communication",
        "number": 2,
        "relatedConcepts": [
          "Purpose",
          "Message",
          "Bias"
        ],
        "topics": [
          "Advertisements",
          "News articles",
          "Speeches"
        ]
      },
      {
        "title": "Poetic Voices",
        "assessmentCriteria": [
          "A: Analysing",
          "C: Producing text",
          "D: Using language"
        ],
        "atlSkills": [
          "Thinking skills: Creative thinking",
          "Self-management skills"
        ],
        "commandTerms": [
          "Interpret",
          "Explain",
          "Compare",
          "Contrast",
          "Synthesize"
        ],
        "globalContext": "Identities and relationships",
        "keyConcept": "Aesthetics",
        "number": 3,
        "relatedConcepts": [
          "Style",
          "Imagery",
          "Theme"
        ],
        "topics": [
          "Poetry forms",
          "Figurative language",
          "Poetic devices"
        ]
      },
      {
        "title": "Drama and Performance",
        "assessmentCriteria": [
          "A: Analysing",
          "B: Organizing",
          "C: Producing text"
        ],
        "atlSkills": [
          "Social skills",
          "Communication skills"
        ],
        "commandTerms": [
          "Describe",
          "Analyze",
          "Present",
          "Discuss",
          "Evaluate"
        ],
        "globalContext": "Personal and cultural expression",
        "keyConcept": "Creativity",
        "number": 4,
        "relatedConcepts": [
          "Role",
          "Conflict",
          "Audience"
        ],
        "topics": [
          "Play scripts",
          "Dramatic elements",
          "Performance"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "MYP",
    "gradeFrom": 6,
    "gradeTo": 10,
    "group": "Language Acquisition",
    "subject": "French",
    "units": [
      {
        "title": "Qui suis-je? (Who am I?)",
        "assessmentCriteria": [
          "Criterion A",
          "Criterion C"
        ],
        "atlSkills": [
          "Communication skills",
          "Social skills"
        ],
        "commandTerms": [
          "Identify",
          "Describe",
          "State",
          "Present"
        ],
        "globalContext": "Identities and relationships",
        "keyConcept": "Communication",
        "number": 1,
        "relatedConcepts": [
          "Identity",
          "Self-expression"
        ],
        "topics": [
          "Personal information",
          "Family",
          "Friends",
          "Physical description"
        ]
      },
      {
        "title": "Ma vie quotidienne (My daily life)",
        "assessmentCriteria": [
          "Criterion B",
          "Criterion D"
        ],
        "atlSkills": [
          "Thinking skills",
          "Self-management skills"
        ],
        "commandTerms": [
          "Analyze",
          "Compare",
          "Contrast",
          "Summarize",
          "Interpret"
        ],
        "globalContext": "Orientation in space and time",
        "keyConcept": "Connections",
        "number": 2,
        "relatedConcepts": [
          "Context",
          "Purpose",
          "Structure"
        ],
        "topics": [
          "School routine",
          "Hobbies",
          "Daily activities",
          "Food and meals"
        ]
      },
      {
        "title": "Fêtes et traditions (Festivals and traditions)",
        "assessmentCriteria": [
          "Criterion A",
          "Criterion B",
          "Criterion C"
        ],
        "atlSkills": [
          "Research skills",
          "Thinking skills"
        ],
        "commandTerms": [
          "Explain",
          "Discuss",
          "Evaluate",
          "Illustrate",
          "Outline"
        ],
        "globalContext": "Personal and cultural expression",
        "keyConcept": "Culture",
        "number": 3,
        "relatedConcepts": [
          "Convention",
          "Theme"
        ],
        "topics": [
          "French holidays",
          "Cultural events",
          "Traditions",
          "Art and music"
        ]
      },
      {
        "title": "Voyager et protéger (Travel and protect)",
        "assessmentCriteria": [
          "Criterion C",
          "Criterion D"
        ],
        "atlSkills": [
          "Communication skills",
          "Self-management skills"
        ],
        "commandTerms": [
          "Create",
          "Propose",
          "Argue",
          "Justify",
          "Develop",
          "Reflect"
        ],
        "globalContext": "Globalization and sustainability",
        "keyConcept": "Creativity",
        "number": 4,
        "relatedConcepts": [
          "Style",
          "Genre",
          "Meaning"
        ],
        "topics": [
          "Travel destinations",
          "Transportation",
          "Environment",
          "Global issues"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "MYP",
    "gradeFrom": 6,
    "gradeTo": 10,
    "group": "Language Acquisition",
    "subject": "Hindi",
    "units": [
      {
        "title": "Phase 1: Beginning Language Learners",
        "assessmentCriteria": [
          "Comprehending spoken and visual text",
          "Comprehending written and visual text",
          "Communicating in response to spoken and visual text",
          "Communicating in response to written and visual text"
        ],
        "atlSkills": [
          "Communication skills",
          "Social skills",
          "Thinking skills"
        ],
        "commandTerms": [
          "Identify",
          "Describe",
          "State",
          "List",
          "Name",
          "Recount"
        ],
        "globalContext": "Identities and relationships",
        "keyConcept": "Communication",
        "number": 1,
        "relatedConcepts": [
          "Audience",
          "Context",
          "Meaning"
        ]
      },
      {
        "title": "Phase 2: Developing Language Learners",
        "assessmentCriteria": [
          "Comprehending spoken and visual text",
          "Comprehending written and visual text",
          "Communicating in response to spoken and visual text",
          "Communicating in response to written and visual text"
        ],
        "atlSkills": [
          "Communication skills",
          "Social skills",
          "Thinking skills"
        ],
        "commandTerms": [
          "Identify",
          "Describe",
          "Explain",
          "Summarize",
          "Compare",
          "Present"
        ],
        "globalContext": "Identities and relationships",
        "keyConcept": "Communication",
        "number": 2,
        "relatedConcepts": [
          "Audience",
          "Context",
          "Purpose"
        ]
      },
      {
        "title": "Phase 3: Using Language Learners",
        "assessmentCriteria": [
          "Comprehending spoken and visual text",
          "Comprehending written and visual text",
          "Communicating in response to spoken and visual text",
          "Communicating in response to written and visual text"
        ],
        "atlSkills": [
          "Communication skills",
          "Thinking skills",
          "Research skills"
        ],
        "commandTerms": [
          "Describe",
          "Explain",
          "Analyze",
          "Justify",
          "Interpret",
          "Discuss"
        ],
        "globalContext": "Personal and cultural expression",
        "keyConcept": "Communication",
        "number": 3,
        "relatedConcepts": [
          "Context",
          "Purpose",
          "Style"
        ]
      },
      {
        "title": "Phase 4: Consolidating Language Learners",
        "assessmentCriteria": [
          "Comprehending spoken and visual text",
          "Comprehending written and visual text",
          "Communicating in response to spoken and visual text",
          "Communicating in response to written and visual text"
        ],
        "atlSkills": [
          "Communication skills",
          "Thinking skills",
          "Research skills"
        ],
        "commandTerms": [
          "Explain",
          "Analyze",
          "Evaluate",
          "Justify",
          "Interpret",
          "Discuss"
        ],
        "globalContext": "Personal and cultural expression",
        "keyConcept": "Communication",
        "number": 4,
        "relatedConcepts": [
          "Purpose",
          "Style",
          "Theme"
        ]
      },
      {
        "title": "Phase 5: Expanding Language Learners",
        "assessmentCriteria": [
          "Comprehending spoken and visual text",
          "Comprehending written and visual text",
          "Communicating in response to spoken and visual text",
          "Communicating in response to written and visual text"
        ],
        "atlSkills": [
          "Communication skills",
          "Thinking skills",
          "Self-management skills"
        ],
        "commandTerms": [
          "Analyze",
          "Evaluate",
          "Justify",
          "Synthesize",
          "Interpret",
          "Discuss"
        ],
        "globalContext": "Globalisation and sustainability",
        "keyConcept": "Communication",
        "number": 5,
        "relatedConcepts": [
          "Style",
          "Theme",
          "Form"
        ]
      },
      {
        "title": "Phase 6: Empowering Language Learners",
        "assessmentCriteria": [
          "Comprehending spoken and visual text",
          "Comprehending written and visual text",
          "Communicating in response to spoken and visual text",
          "Communicating in response to written and visual text"
        ],
        "atlSkills": [
          "Communication skills",
          "Thinking skills",
          "Self-management skills"
        ],
        "commandTerms": [
          "Analyze",
          "Evaluate",
          "Justify",
          "Synthesize",
          "Create",
          "Argue"
        ],
        "globalContext": "Globalisation and sustainability",
        "keyConcept": "Communication",
        "number": 6,
        "relatedConcepts": [
          "Theme",
          "Form",
          "Message"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "MYP",
    "gradeFrom": 6,
    "gradeTo": 10,
    "group": "Individuals and Societies",
    "subject": "Individuals and Societies",
    "units": [
      {
        "title": "Ancient Civilizations and Their Legacies",
        "assessmentCriteria": [
          "Knowing and understanding",
          "Investigating"
        ],
        "atlSkills": [
          "Research: Formulate questions",
          "Thinking: Analyze arguments"
        ],
        "commandTerms": [
          "Describe",
          "Explain",
          "Identify",
          "Outline",
          "Compare",
          "Contrast"
        ],
        "globalContext": "Orientation in space and time",
        "keyConcept": "Time",
        "number": 1,
        "relatedConcepts": [
          "Culture",
          "Systems",
          "Power"
        ]
      },
      {
        "title": "Global Trade and Interconnectedness",
        "assessmentCriteria": [
          "Investigating",
          "Communicating"
        ],
        "atlSkills": [
          "Communication: Organize information",
          "Research: Gather data"
        ],
        "commandTerms": [
          "Analyze",
          "Evaluate",
          "Discuss",
          "Justify",
          "Suggest",
          "Examine"
        ],
        "globalContext": "Globalization and sustainability",
        "keyConcept": "Global interactions",
        "number": 2,
        "relatedConcepts": [
          "Production",
          "Consumption",
          "Scarcity"
        ]
      },
      {
        "title": "Human Rights and Social Justice",
        "assessmentCriteria": [
          "Thinking critically",
          "Communicating"
        ],
        "atlSkills": [
          "Thinking: Evaluate evidence",
          "Social: Collaborate"
        ],
        "commandTerms": [
          "Argue",
          "Justify",
          "Interpret",
          "Synthesize",
          "Explain",
          "Discuss"
        ],
        "globalContext": "Fairness and development",
        "keyConcept": "Fairness",
        "number": 3,
        "relatedConcepts": [
          "Equity",
          "Governance",
          "Conflict"
        ]
      },
      {
        "title": "Environmental Challenges and Solutions",
        "assessmentCriteria": [
          "Knowing and understanding",
          "Thinking critically"
        ],
        "atlSkills": [
          "Research: Process data",
          "Thinking: Generate ideas"
        ],
        "commandTerms": [
          "Describe",
          "Analyze",
          "Evaluate",
          "Suggest",
          "Examine",
          "Outline"
        ],
        "globalContext": "Globalization and sustainability",
        "keyConcept": "Systems",
        "number": 4,
        "relatedConcepts": [
          "Sustainability",
          "Environment",
          "Resources"
        ]
      },
      {
        "title": "Exploring Identity and Cultural Expression",
        "assessmentCriteria": [
          "Knowing and understanding",
          "Communicating"
        ],
        "atlSkills": [
          "Self-management: Reflect on learning",
          "Communication: Present information"
        ],
        "commandTerms": [
          "Describe",
          "Explain",
          "Interpret",
          "Identify",
          "Discuss",
          "Compare"
        ],
        "globalContext": "Identities and relationships",
        "keyConcept": "Identity",
        "number": 5,
        "relatedConcepts": [
          "Culture",
          "Perspective",
          "Beliefs"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "MYP",
    "gradeFrom": 6,
    "gradeTo": 10,
    "group": "Sciences",
    "subject": "Integrated Sciences",
    "units": [
      {
        "title": "Scientific Inquiry and Measurement",
        "assessmentCriteria": [
          "Criterion A: Knowing and understanding",
          "Criterion B: Inquiring and designing"
        ],
        "atlSkills": [
          "Information literacy skills",
          "Critical thinking skills"
        ],
        "commandTerms": [
          "Define",
          "Describe",
          "Identify",
          "State",
          "Outline",
          "Explain"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Form",
        "number": 1,
        "relatedConcepts": [
          "Evidence",
          "Models",
          "Measurement"
        ],
        "topics": [
          "Scientific method",
          "Variables",
          "Data collection",
          "Units and precision"
        ]
      },
      {
        "title": "States of Matter and Energy Transformations",
        "assessmentCriteria": [
          "Criterion A: Knowing and understanding",
          "Criterion C: Processing and evaluating"
        ],
        "atlSkills": [
          "Creative thinking skills",
          "Communication skills"
        ],
        "commandTerms": [
          "Explain",
          "Compare",
          "Analyze",
          "Discuss",
          "Evaluate",
          "Suggest"
        ],
        "globalContext": "Globalization and sustainability",
        "keyConcept": "Change",
        "number": 2,
        "relatedConcepts": [
          "Energy",
          "Transformation",
          "Patterns"
        ],
        "topics": [
          "States of matter",
          "Chemical reactions",
          "Energy forms",
          "Conservation of energy"
        ]
      },
      {
        "title": "Cells, Systems, and Interactions",
        "assessmentCriteria": [
          "Criterion A: Knowing and understanding",
          "Criterion D: Reflecting on the impacts of science"
        ],
        "atlSkills": [
          "Collaboration skills",
          "Research skills"
        ],
        "commandTerms": [
          "Describe",
          "Identify",
          "Explain",
          "Justify",
          "Outline",
          "Summarize"
        ],
        "globalContext": "Identities and relationships",
        "keyConcept": "Systems",
        "number": 3,
        "relatedConcepts": [
          "Interaction",
          "Function",
          "Balance"
        ],
        "topics": [
          "Cell structure",
          "Body systems",
          "Ecosystems",
          "Biodiversity"
        ]
      },
      {
        "title": "Forces, Motion, and Their Applications",
        "assessmentCriteria": [
          "Criterion B: Inquiring and designing",
          "Criterion C: Processing and evaluating"
        ],
        "atlSkills": [
          "Critical thinking skills",
          "Self-management skills"
        ],
        "commandTerms": [
          "Apply",
          "Calculate",
          "Formulate",
          "Analyze",
          "Evaluate",
          "Discuss"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Connections",
        "number": 4,
        "relatedConcepts": [
          "Movement",
          "Causality",
          "Structure"
        ],
        "topics": [
          "Types of forces",
          "Newton's laws",
          "Work and power",
          "Simple machines"
        ]
      },
      {
        "title": "Earth's Systems and Space Exploration",
        "assessmentCriteria": [
          "Criterion A: Knowing and understanding",
          "Criterion D: Reflecting on the impacts of science"
        ],
        "atlSkills": [
          "Information literacy skills",
          "Communication skills"
        ],
        "commandTerms": [
          "Describe",
          "Explain",
          "Suggest",
          "Justify",
          "Outline",
          "Compare"
        ],
        "globalContext": "Orientation in space and time",
        "keyConcept": "Global interactions",
        "number": 5,
        "relatedConcepts": [
          "Sustainability",
          "Patterns",
          "Cycles"
        ],
        "topics": [
          "Geological processes",
          "Weather and climate",
          "Solar system",
          "Space technology"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "MYP",
    "gradeFrom": 6,
    "gradeTo": 10,
    "group": "Mathematics",
    "subject": "Mathematics",
    "units": [
      {
        "title": "Number Systems and Operations",
        "assessmentCriteria": [
          "Knowing and Understanding",
          "Communicating"
        ],
        "atlSkills": [
          "Organization skills",
          "Transfer skills"
        ],
        "commandTerms": [
          "Calculate",
          "Describe",
          "Explain",
          "Identify",
          "Solve"
        ],
        "globalContext": "Identities and Relationships",
        "keyConcept": "Logic",
        "number": 1,
        "relatedConcepts": [
          "Quantity",
          "Equivalence",
          "Representation"
        ],
        "topics": [
          "Integers",
          "Rational numbers",
          "Operations",
          "Scientific notation"
        ]
      },
      {
        "title": "Geometric Properties and Measurement",
        "assessmentCriteria": [
          "Investigating Patterns",
          "Applying Mathematics in Real-life Contexts"
        ],
        "atlSkills": [
          "Critical-thinking skills",
          "Collaboration skills"
        ],
        "commandTerms": [
          "Construct",
          "Estimate",
          "Justify",
          "Measure",
          "Sketch"
        ],
        "globalContext": "Orientation in Space and Time",
        "keyConcept": "Form",
        "number": 2,
        "relatedConcepts": [
          "Space",
          "Measurement",
          "Pattern"
        ],
        "topics": [
          "2D and 3D shapes",
          "Area",
          "Volume",
          "Pythagorean theorem"
        ]
      },
      {
        "title": "Data Handling and Probability",
        "assessmentCriteria": [
          "Communicating",
          "Applying Mathematics in Real-life Contexts"
        ],
        "atlSkills": [
          "Information literacy skills",
          "Reflection skills"
        ],
        "commandTerms": [
          "Analyze",
          "Compare",
          "Interpret",
          "Predict",
          "Represent"
        ],
        "globalContext": "Scientific and Technical Innovation",
        "keyConcept": "Change",
        "number": 3,
        "relatedConcepts": [
          "Data",
          "Probability",
          "System"
        ],
        "topics": [
          "Data collection",
          "Graphs",
          "Mean, Median, Mode",
          "Likelihood"
        ]
      },
      {
        "title": "Algebraic Expressions and Functions",
        "assessmentCriteria": [
          "Knowing and Understanding",
          "Investigating Patterns"
        ],
        "atlSkills": [
          "Communication skills",
          "Self-management skills"
        ],
        "commandTerms": [
          "Determine",
          "Evaluate",
          "Formulate",
          "Graph",
          "Simplify",
          "Verify"
        ],
        "globalContext": "Globalisation and Sustainability",
        "keyConcept": "Relationships",
        "number": 4,
        "relatedConcepts": [
          "Function",
          "Model",
          "System"
        ],
        "topics": [
          "Expressions",
          "Equations",
          "Inequalities",
          "Linear functions"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "MYP",
    "gradeFrom": 6,
    "gradeTo": 10,
    "group": "Arts",
    "subject": "Performing Arts",
    "units": [
      {
        "title": "Elements of Performance",
        "assessmentCriteria": [
          "A: Knowing and Understanding",
          "B: Developing Skills"
        ],
        "atlSkills": [
          "Creative Thinking",
          "Self-management"
        ],
        "commandTerms": [
          "Describe",
          "Identify",
          "Explain",
          "Outline"
        ],
        "globalContext": "Personal and Cultural Expression",
        "keyConcept": "Aesthetics",
        "number": 1,
        "relatedConcepts": [
          "Expression",
          "Form",
          "Interpretation"
        ],
        "topics": [
          "Elements of drama",
          "Music fundamentals",
          "Dance techniques",
          "Performance skills"
        ]
      },
      {
        "title": "Collaborative Creation",
        "assessmentCriteria": [
          "C: Thinking Creatively",
          "D: Responding"
        ],
        "atlSkills": [
          "Collaboration",
          "Communication"
        ],
        "commandTerms": [
          "Create",
          "Present",
          "Justify",
          "Analyze"
        ],
        "globalContext": "Identities and Relationships",
        "keyConcept": "Communication",
        "number": 2,
        "relatedConcepts": [
          "Innovation",
          "Role",
          "Audience"
        ],
        "topics": [
          "Ensemble work",
          "Devised performance",
          "Improvisation",
          "Rehearsal processes"
        ]
      },
      {
        "title": "Performance and Society",
        "assessmentCriteria": [
          "A: Knowing and Understanding",
          "D: Responding"
        ],
        "atlSkills": [
          "Research",
          "Critical Thinking"
        ],
        "commandTerms": [
          "Discuss",
          "Compare",
          "Contrast",
          "Interpret"
        ],
        "globalContext": "Globalisation and Sustainability",
        "keyConcept": "Culture",
        "number": 3,
        "relatedConcepts": [
          "Tradition",
          "Genre",
          "Style"
        ],
        "topics": [
          "Social impact of art",
          "Cultural performances",
          "Historical contexts",
          "Ethical considerations"
        ]
      },
      {
        "title": "Design and Production",
        "assessmentCriteria": [
          "B: Developing Skills",
          "C: Thinking Creatively"
        ],
        "atlSkills": [
          "Information Literacy",
          "Organization"
        ],
        "commandTerms": [
          "Apply",
          "Design",
          "Construct",
          "Evaluate"
        ],
        "globalContext": "Scientific and Technical Innovation",
        "keyConcept": "Development",
        "number": 4,
        "relatedConcepts": [
          "Function",
          "Innovation",
          "Structure"
        ],
        "topics": [
          "Stagecraft",
          "Lighting design",
          "Sound design",
          "Costume and set design"
        ]
      },
      {
        "title": "Global Performance Traditions",
        "assessmentCriteria": [
          "A: Knowing and Understanding",
          "D: Responding"
        ],
        "atlSkills": [
          "Intercultural Understanding",
          "Research"
        ],
        "commandTerms": [
          "Investigate",
          "Analyze",
          "Explain",
          "Compare",
          "Contrast",
          "Synthesize"
        ],
        "globalContext": "Orientations in Space and Time",
        "keyConcept": "Identity",
        "number": 5,
        "relatedConcepts": [
          "Tradition",
          "Context",
          "Transformation"
        ],
        "topics": [
          "World music",
          "Traditional dance forms",
          "Ritual theatre",
          "Cultural exchange in performance"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "MYP",
    "gradeFrom": 6,
    "gradeTo": 10,
    "group": "Physical and Health Education",
    "subject": "Physical and Health Education",
    "units": [
      {
        "title": "Movement Skills and Performance",
        "assessmentCriteria": [
          "Criterion C: Applying and performing",
          "Criterion D: Reflecting and improving performance"
        ],
        "atlSkills": [
          "Self-management",
          "Thinking",
          "Communication"
        ],
        "commandTerms": [
          "Apply",
          "Analyze",
          "Evaluate",
          "Refine"
        ],
        "globalContext": "Identities and Relationships",
        "keyConcept": "Change",
        "number": 1,
        "relatedConcepts": [
          "Movement",
          "Performance",
          "Refinement"
        ],
        "topics": [
          "Skill acquisition",
          "Motor learning",
          "Game play"
        ]
      },
      {
        "title": "Healthy Lifestyles and Choices",
        "assessmentCriteria": [
          "Criterion A: Knowing and understanding",
          "Criterion B: Planning for performance"
        ],
        "atlSkills": [
          "Self-management",
          "Research",
          "Thinking"
        ],
        "commandTerms": [
          "Define",
          "Explain",
          "Compare",
          "Propose"
        ],
        "globalContext": "Personal and Cultural Expression",
        "keyConcept": "Development",
        "number": 2,
        "relatedConcepts": [
          "Health",
          "Choices",
          "Well-being"
        ],
        "topics": [
          "Nutrition",
          "Mental health",
          "Substance use"
        ]
      },
      {
        "title": "Rules, Strategies, and Tactics",
        "assessmentCriteria": [
          "Criterion A: Knowing and understanding",
          "Criterion B: Planning for performance",
          "Criterion C: Applying and performing"
        ],
        "atlSkills": [
          "Thinking",
          "Communication",
          "Social"
        ],
        "commandTerms": [
          "Describe",
          "Explain",
          "Design",
          "Apply",
          "Evaluate"
        ],
        "globalContext": "Scientific and Technical Innovation",
        "keyConcept": "Logic",
        "number": 3,
        "relatedConcepts": [
          "Systems",
          "Strategy",
          "Interaction"
        ],
        "topics": [
          "Team sports",
          "Individual sports",
          "Fair play"
        ]
      },
      {
        "title": "Fitness and Training Principles",
        "assessmentCriteria": [
          "Criterion A: Knowing and understanding",
          "Criterion B: Planning for performance",
          "Criterion D: Reflecting and improving performance"
        ],
        "atlSkills": [
          "Self-management",
          "Thinking",
          "Research"
        ],
        "commandTerms": [
          "Define",
          "Explain",
          "Apply",
          "Analyze",
          "Justify"
        ],
        "globalContext": "Globalization and Sustainability",
        "keyConcept": "Form",
        "number": 4,
        "relatedConcepts": [
          "Balance",
          "Energy",
          "Adaptation"
        ],
        "topics": [
          "Components of fitness",
          "Training methods",
          "Goal setting"
        ]
      },
      {
        "title": "Safety and Risk Management",
        "assessmentCriteria": [
          "Criterion A: Knowing and understanding",
          "Criterion B: Planning for performance"
        ],
        "atlSkills": [
          "Thinking",
          "Communication",
          "Social"
        ],
        "commandTerms": [
          "Identify",
          "Describe",
          "Explain",
          "Propose",
          "Evaluate"
        ],
        "globalContext": "Fairness and Development",
        "keyConcept": "Causation",
        "number": 5,
        "relatedConcepts": [
          "Safety",
          "Risk",
          "Prevention"
        ],
        "topics": [
          "Injury prevention",
          "First aid",
          "Environmental safety"
        ]
      },
      {
        "title": "Movement Composition and Aesthetics",
        "assessmentCriteria": [
          "Criterion C: Applying and performing",
          "Criterion D: Reflecting and improving performance"
        ],
        "atlSkills": [
          "Thinking",
          "Communication",
          "Self-management"
        ],
        "commandTerms": [
          "Describe",
          "Create",
          "Analyze",
          "Interpret",
          "Evaluate"
        ],
        "globalContext": "Personal and Cultural Expression",
        "keyConcept": "Aesthetics",
        "number": 6,
        "relatedConcepts": [
          "Expression",
          "Creativity",
          "Interpretation"
        ],
        "topics": [
          "Dance",
          "Gymnastics",
          "Movement sequences"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "MYP",
    "gradeFrom": 9,
    "gradeTo": 10,
    "group": "Sciences",
    "subject": "Physics",
    "units": [
      {
        "title": "Forces and Motion",
        "assessmentCriteria": [
          "Criterion A: Knowing and understanding",
          "Criterion B: Inquiring and designing"
        ],
        "atlSkills": [
          "Critical thinking",
          "Information literacy"
        ],
        "commandTerms": [
          "Describe",
          "Explain",
          "Analyze",
          "Calculate",
          "State",
          "Outline"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Change",
        "number": 1,
        "relatedConcepts": [
          "Energy",
          "Interaction",
          "Models"
        ],
        "topics": [
          "Kinematics",
          "Dynamics",
          "Newton's Laws",
          "Work and Power"
        ]
      },
      {
        "title": "Energy and Waves",
        "assessmentCriteria": [
          "Criterion B: Inquiring and designing",
          "Criterion C: Processing and evaluating"
        ],
        "atlSkills": [
          "Collaboration",
          "Communication"
        ],
        "commandTerms": [
          "Identify",
          "Compare",
          "Contrast",
          "Evaluate",
          "Justify",
          "Predict"
        ],
        "globalContext": "Globalisation and sustainability",
        "keyConcept": "Systems",
        "number": 2,
        "relatedConcepts": [
          "Transformation",
          "Patterns",
          "Function"
        ],
        "topics": [
          "Forms of Energy",
          "Conservation of Energy",
          "Wave Properties",
          "Sound and Light Waves"
        ]
      },
      {
        "title": "Electricity and Magnetism",
        "assessmentCriteria": [
          "Criterion C: Processing and evaluating",
          "Criterion D: Reflecting on the impacts of science"
        ],
        "atlSkills": [
          "Self-management",
          "Creative thinking"
        ],
        "commandTerms": [
          "Define",
          "Illustrate",
          "Interpret",
          "Discuss",
          "Formulate",
          "Suggest"
        ],
        "globalContext": "Identities and relationships",
        "keyConcept": "Relationships",
        "number": 3,
        "relatedConcepts": [
          "Causality",
          "Evidence",
          "Structure"
        ],
        "topics": [
          "Electric Circuits",
          "Current, Voltage, Resistance",
          "Magnetic Fields",
          "Electromagnetic Induction"
        ]
      },
      {
        "title": "Space and the Universe",
        "assessmentCriteria": [
          "Criterion A: Knowing and understanding",
          "Criterion D: Reflecting on the impacts of science"
        ],
        "atlSkills": [
          "Information literacy",
          "Critical thinking"
        ],
        "commandTerms": [
          "Outline",
          "Describe",
          "Explain",
          "Analyze",
          "Discuss",
          "Propose"
        ],
        "globalContext": "Orientations in space and time",
        "keyConcept": "Form",
        "number": 4,
        "relatedConcepts": [
          "Space",
          "Time",
          "Models"
        ],
        "topics": [
          "Solar System",
          "Stars and Galaxies",
          "Cosmology",
          "Space Exploration"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "MYP",
    "gradeFrom": 6,
    "gradeTo": 10,
    "group": "Language Acquisition",
    "subject": "Spanish",
    "units": [
      {
        "title": "My World and Me",
        "assessmentCriteria": [
          "Comprehending spoken and visual text",
          "Comprehending written and visual text"
        ],
        "atlSkills": [
          "Communication (listening)",
          "Self-management (organization)"
        ],
        "commandTerms": [
          "Identify",
          "Describe",
          "State",
          "List",
          "Name"
        ],
        "globalContext": "Identities and Relationships",
        "keyConcept": "Identity",
        "number": 1,
        "relatedConcepts": [
          "Self",
          "Communication",
          "Patterns"
        ]
      },
      {
        "title": "School Life and Leisure",
        "assessmentCriteria": [
          "Communicating in response to spoken and visual text",
          "Using language in spoken and written form"
        ],
        "atlSkills": [
          "Social (collaboration)",
          "Research (information literacy)"
        ],
        "commandTerms": [
          "Explain",
          "Compare",
          "Contrast",
          "Justify",
          "Outline"
        ],
        "globalContext": "Personal and Cultural Expression",
        "keyConcept": "Culture",
        "number": 2,
        "relatedConcepts": [
          "Tradition",
          "Expression",
          "Systems"
        ]
      },
      {
        "title": "Healthy Living",
        "assessmentCriteria": [
          "Comprehending spoken and visual text",
          "Communicating in response to spoken and visual text"
        ],
        "atlSkills": [
          "Thinking (critical thinking)",
          "Self-management (affective skills)"
        ],
        "commandTerms": [
          "Analyze",
          "Discuss",
          "Evaluate",
          "Propose",
          "Suggest"
        ],
        "globalContext": "Scientific and Technical Innovation",
        "keyConcept": "Change",
        "number": 3,
        "relatedConcepts": [
          "Health",
          "Choice",
          "Consequences"
        ]
      },
      {
        "title": "Exploring Our Planet",
        "assessmentCriteria": [
          "Comprehending written and visual text",
          "Using language in spoken and written form"
        ],
        "atlSkills": [
          "Communication (writing)",
          "Research (media literacy)"
        ],
        "commandTerms": [
          "Synthesize",
          "Argue",
          "Interpret",
          "Formulate",
          "Recommend"
        ],
        "globalContext": "Globalization and Sustainability",
        "keyConcept": "Global Interactions",
        "number": 4,
        "relatedConcepts": [
          "Environment",
          "Responsibility",
          "Perspective"
        ]
      },
      {
        "title": "Community and Celebrations",
        "assessmentCriteria": [
          "Comprehending spoken and visual text",
          "Comprehending written and visual text",
          "Communicating in response to spoken and visual text",
          "Using language in spoken and written form"
        ],
        "atlSkills": [
          "Social (empathy)",
          "Thinking (creative thinking)"
        ],
        "commandTerms": [
          "Reflect",
          "Create",
          "Present",
          "Justify",
          "Develop",
          "Explain"
        ],
        "globalContext": "Fairness and Development",
        "keyConcept": "Community",
        "number": 5,
        "relatedConcepts": [
          "Celebration",
          "Belief",
          "Values"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  },
  {
    "programme": "MYP",
    "gradeFrom": 6,
    "gradeTo": 10,
    "group": "Arts",
    "subject": "Visual Arts",
    "units": [
      {
        "title": "Exploring Elements and Principles",
        "assessmentCriteria": [
          "A: Knowing and understanding",
          "B: Developing skills"
        ],
        "atlSkills": [
          "Thinking skills",
          "Communication skills"
        ],
        "commandTerms": [
          "Describe",
          "Identify",
          "Explain",
          "Analyze",
          "Outline"
        ],
        "globalContext": "Personal and cultural expression",
        "keyConcept": "Aesthetics",
        "number": 1,
        "relatedConcepts": [
          "Composition",
          "Form",
          "Function"
        ],
        "topics": [
          "Elements of art",
          "Principles of design",
          "Visual analysis"
        ]
      },
      {
        "title": "Self-Portraiture and Identity",
        "assessmentCriteria": [
          "A: Knowing and understanding",
          "C: Thinking creatively"
        ],
        "atlSkills": [
          "Self-management skills",
          "Social skills"
        ],
        "commandTerms": [
          "Analyze",
          "Compare",
          "Justify",
          "Evaluate",
          "Create"
        ],
        "globalContext": "Identities and relationships",
        "keyConcept": "Identity",
        "number": 2,
        "relatedConcepts": [
          "Culture",
          "Interpretation",
          "Representation"
        ],
        "topics": [
          "Self-portraits",
          "Cultural identity",
          "Symbolism"
        ]
      },
      {
        "title": "Art as a Voice",
        "assessmentCriteria": [
          "B: Developing skills",
          "D: Responding"
        ],
        "atlSkills": [
          "Research skills",
          "Communication skills"
        ],
        "commandTerms": [
          "Investigate",
          "Propose",
          "Design",
          "Present",
          "Reflect",
          "Interpret"
        ],
        "globalContext": "Globalisation and sustainability",
        "keyConcept": "Communication",
        "number": 3,
        "relatedConcepts": [
          "Message",
          "Perspective",
          "Society"
        ],
        "topics": [
          "Social commentary",
          "Activist art",
          "Public art"
        ]
      },
      {
        "title": "Experimenting with Media",
        "assessmentCriteria": [
          "B: Developing skills",
          "C: Thinking creatively"
        ],
        "atlSkills": [
          "Thinking skills",
          "Self-management skills"
        ],
        "commandTerms": [
          "Experiment",
          "Manipulate",
          "Adapt",
          "Develop",
          "Refine",
          "Produce"
        ],
        "globalContext": "Scientific and technical innovation",
        "keyConcept": "Change",
        "number": 4,
        "relatedConcepts": [
          "Innovation",
          "Process",
          "Technique"
        ],
        "topics": [
          "Mixed media",
          "Digital art",
          "Sculpture"
        ]
      },
      {
        "title": "Art Across Cultures and Time",
        "assessmentCriteria": [
          "A: Knowing and understanding",
          "D: Responding"
        ],
        "atlSkills": [
          "Research skills",
          "Thinking skills"
        ],
        "commandTerms": [
          "Research",
          "Discuss",
          "Explain",
          "Compare",
          "Analyze",
          "Evaluate"
        ],
        "globalContext": "Orientation in space and time",
        "keyConcept": "Culture",
        "number": 5,
        "relatedConcepts": [
          "Context",
          "Tradition",
          "Style"
        ],
        "topics": [
          "Art history",
          "Cultural art forms",
          "Art movements"
        ]
      },
      {
        "title": "Presenting Your Art",
        "assessmentCriteria": [
          "B: Developing skills",
          "C: Thinking creatively",
          "D: Responding"
        ],
        "atlSkills": [
          "Communication skills",
          "Social skills"
        ],
        "commandTerms": [
          "Plan",
          "Organize",
          "Present",
          "Justify",
          "Reflect",
          "Evaluate"
        ],
        "globalContext": "Fairness and development",
        "keyConcept": "Perspective",
        "number": 6,
        "relatedConcepts": [
          "Audience",
          "Presentation",
          "Purpose"
        ],
        "topics": [
          "Exhibition design",
          "Curation",
          "Artist statements"
        ]
      }
    ],
    "verified": false,
    "source": "model-drafted"
  }
];
