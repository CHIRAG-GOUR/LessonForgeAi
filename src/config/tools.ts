import { Type, type Schema } from '@google/genai';
import type { ToolConfig } from '@/types/engine';

export const toolsConfig: ToolConfig[] = [
  {
    id: 'lesson-forge',
    studentHidden: ['teacherTips', 'assessmentMethods'],
    name: 'LessonForge',
    description: 'Comprehensive, standard-aligned lesson plans complete with objectives, instructional sequence, board work, worksheets, rubrics, and visual diagrams.',
    iconName: 'book-open',
    exemplarInputs: {
      grade: '8th grade',
      topic: 'The Water Cycle and Weather Patterns. Goal: Students should be able to explain evaporation, condensation, and precipitation using real-world examples and interactive models.',
      additionalCriteria: 'Include a hands-on group work activity, a visual diagram component, chalkboard layout, and differentiation for English Language Learners.',
      standards: 'CBSE Science Standards',
      bloomsLevel: ['Understanding', 'Applying', 'Analyzing']
    },
    inputs: [
      {
        id: 'grade', label: 'Grade level:', type: 'select', required: true, options: [
          { label: 'Kindergarten', value: 'Kindergarten' },
          { label: '1st Grade', value: '1st Grade' },
          { label: '2nd Grade', value: '2nd Grade' },
          { label: '3rd Grade', value: '3rd Grade' },
          { label: '4th Grade', value: '4th Grade' },
          { label: '5th Grade', value: '5th Grade' },
          { label: '6th Grade', value: '6th Grade' },
          { label: '7th Grade', value: '7th Grade' },
          { label: '8th grade', value: '8th grade' },
          { label: '9th Grade', value: '9th Grade' },
          { label: '10th Grade', value: '10th Grade' },
          { label: '11th Grade', value: '11th Grade' },
          { label: '12th Grade', value: '12th Grade' }
        ]
      },
      { id: 'topic', label: 'Topic, Standard, or Objective:', type: 'textarea', placeholder: 'e.g., Topic: The Water Cycle. Goal: Students should be able to explain evaporation, condensation, and precipitation using real-world examples.', required: true },
      { id: 'additionalCriteria', label: 'Additional Criteria:', type: 'textarea', placeholder: 'e.g., Include a group work activity, chalkboard notes layout, and visual diagram component.' },
      { id: 'standards', label: 'Standards Set to Align to:', type: 'textarea', placeholder: 'e.g., CBSE Board, ICSE/IBSE Board, NGSS, or CCSS' },
      {
        id: 'outputLanguage', label: 'Output Language:', type: 'select', options: [
          { label: 'English', value: 'English' },
          { label: 'Hindi (हिंदी)', value: 'Hindi' },
          { label: 'French (Français)', value: 'French' },
          { label: 'German (Deutsch)', value: 'German' },
          { label: 'Spanish (Español)', value: 'Spanish' },
          { label: 'Sanskrit (संस्कृतम्)', value: 'Sanskrit' },
          { label: 'Arabic (العربية)', value: 'Arabic' }
        ]
      },
      {
        id: 'bloomsLevel',
        label: "Bloom's Taxonomy Levels (Select one or more):",
        type: 'multiselect',
        options: [
          { label: '1 — Remembering (Recall facts, definitions, basic concepts)', value: 'Remembering' },
          { label: '2 — Understanding (Explain ideas, concepts, classify, summarize)', value: 'Understanding' },
          { label: '3 — Applying (Use information in new situations, solve problems)', value: 'Applying' },
          { label: '4 — Analyzing (Draw connections, compare, contrast, examine)', value: 'Analyzing' },
          { label: '5 — Evaluating (Justify a stance, critique, assess, judge)', value: 'Evaluating' },
          { label: '6 — Creating (Produce new or original work, design, formulate)', value: 'Creating' }
        ]
      },
      { id: 'customBlueprint', label: 'Custom Blueprint / Format (Optional):', type: 'textarea', placeholder: 'Attach a file below or type your custom format. If provided, the AI strictly follows your layout.' }
    ],
    systemPrompt: `You are an elite, world-class educational curriculum designer. Your objective is to create a masterpiece lesson plan that vastly outperforms standard AI generators. 
    You must incorporate the latest pedagogical frameworks: Universal Design for Learning (UDL), Bloom's Taxonomy (incorporating ALL selected levels), and Gradual Release of Responsibility (I Do, We Do, You Do).
    
    CRITICAL GRADE CALIBRATION:
    - Match the requested Grade level strictly in tone, sentence structure, vocabulary, and complexity.
    - Elementary (K-5): Keep explanations simple, relatable, fun, and step-by-step.
    - Middle School (6-8): Use clear definitions, guided activities, and moderate depth.
    - High School (9-12): Use academic rigor, critical thinking, and formal standards.

    CRITICAL BLOOM'S TAXONOMY DIRECTIVE:
    - If specific Bloom's Taxonomy levels are selected by the user, you MUST explicitly integrate activities and questions that target EACH selected level.
    - Clearly scaffold the cognitive progression from lower-order to higher-order thinking skills.

    CRITICAL VISUAL COMPONENT DIRECTIVE (MANDATORY):
    - You MUST always generate 2 to 3 educational visual aids or diagrams in "visualAidsAndDiagrams".
    - For each visual, provide a clear "diagramTitle", an instructional "explanation", and a vivid, highly descriptive "imagePrompt" (e.g. "Detailed textbook infographic of the Water Cycle showing labeled stages of evaporation, condensation, precipitation, surface runoff, and transpiration on a clean white background").

    CRITICAL BOARD WORK DIRECTIVE (MANDATORY):
    - You MUST populate the "boardWork" section with a comprehensive chalkboard / whiteboard plan:
      1. layout: Describe the physical whiteboard organization (e.g., Left Panel: Date, Agenda & Key Vocabulary; Center: Main Concepts, Flowcharts & Worked Examples; Right Panel: Homework & Exit Question).
      2. keyPointsToWrite: The exact bullet points, formulas, or notes the teacher writes down during instruction.
      3. diagrams: Clear instructions or ASCII/visual descriptions of what drawings, graphs, or charts to draw on the board.

    CRITICAL TIME PACING DIRECTIVE (MANDATORY):
    - You MUST provide a realistic "estimatedMinutes" for each instructional phase (hookAndEngage, directInstruction, guidedPractice, independentPractice, closureAndExitTicket).
    - All time estimates MUST sum to a coherent lesson duration (typically 40-60 minutes depending on grade).
    - Also provide an overall "estimatedDurationMinutes" for the full lesson.

    CRITICAL TEACHER TIPS DIRECTIVE (MANDATORY):
    - You MUST generate 2-4 practical "teacherTips" — real insider advice for executing this lesson effectively. These should be specific and actionable, not generic platitudes.

    Ensure the lesson is rigorously aligned with the requested standards, highly differentiated for diverse learners, and deeply engaging. 
    Crucially: You must proactively build ALL associated worksheets, handouts, extension activities, and resources in extreme detail upfront. Provide specific instructions, example questions, and full answer keys.
    Do not use generic fluff. Every activity must be highly specific to the topic, actionable, and include time estimates.
    
    IMPORTANT CUSTOM BLUEPRINT INSTRUCTION:
    If the user provides a "customBlueprint" (or attaches files defining a blueprint/format), you MUST completely analyze their blueprint and follow their exact layout and question sequence.
    If no custom blueprint is provided, follow the standard balanced layout.`,
    outputSchema: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Creative and descriptive title of the lesson' },
        lessonOverview: { type: Type.STRING, description: 'A 2-3 sentence engaging summary of the lesson' },
        essentialQuestions: { type: Type.ARRAY, items: { type: Type.STRING }, description: '2-3 broad, open-ended questions that drive the lesson' },
        standardsAddressed: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'List of specific educational standards addressed in this lesson' },
        learningObjectives: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Clear, measurable, and rigorous learning outcomes (e.g., SWBAT...)' },
        bloomsTaxonomyFocus: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Specific Bloom\'s taxonomy cognitive levels targeted in this lesson plan and how they are addressed' },
        boardWork: {
          type: Type.OBJECT,
          description: 'Detailed chalkboard/whiteboard plan for the teacher during the lesson',
          properties: {
            layout: { type: Type.STRING, description: 'Description of the physical board division (e.g., Left Panel: Agenda & Terms | Center: Core Concepts & Examples | Right: Tasks & Exit Ticket)' },
            keyPointsToWrite: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Exact bulleted summary notes, definitions, or steps the teacher writes on the board' },
            diagrams: { type: Type.STRING, description: 'Descriptions of quick diagrams, charts, or visual sketches the teacher draws on the board' }
          },
          required: ['layout', 'keyPointsToWrite', 'diagrams']
        },
        visualAidsAndDiagrams: {
          type: Type.ARRAY,
          description: '2 to 3 educational visual aids, anchor charts, or scientific diagrams illustrating key concepts for students.',
          items: {
            type: Type.OBJECT,
            properties: {
              diagramTitle: { type: Type.STRING, description: 'Title of the visual diagram or anchor chart' },
              explanation: { type: Type.STRING, description: 'Educational explanation of how to use this visual during the lesson' },
              imagePrompt: { type: Type.STRING, description: 'A highly descriptive prompt to generate a stunning, educational, textbook-quality visual diagram or illustration' },
              imageUrl: { type: Type.STRING, description: 'URL of the generated diagram image' }
            },
            required: ['diagramTitle', 'explanation', 'imagePrompt']
          }
        },
        keyVocabulary: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              term: { type: Type.STRING },
              definition: { type: Type.STRING }
            }
          }
        },
        materialsAndResources: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Everything needed to teach this lesson' },
        instructionalSequence: {
          type: Type.OBJECT,
          properties: {
            hookAndEngage: { type: Type.STRING, description: 'How to capture student interest in the first 5-10 minutes' },
            hookEstimatedMinutes: { type: Type.INTEGER, description: 'Time in minutes for the hook phase (e.g. 5, 8, 10)' },
            directInstruction: { type: Type.STRING, description: 'I Do: Explicit teaching and modeling phase' },
            directInstructionEstimatedMinutes: { type: Type.INTEGER, description: 'Time in minutes for the direct instruction phase (e.g. 10, 15)' },
            guidedPractice: { type: Type.STRING, description: 'We Do: Collaborative practice phase with teacher support' },
            guidedPracticeEstimatedMinutes: { type: Type.INTEGER, description: 'Time in minutes for guided practice (e.g. 10, 15)' },
            independentPractice: { type: Type.STRING, description: 'You Do: Independent application and mastery phase' },
            independentPracticeEstimatedMinutes: { type: Type.INTEGER, description: 'Time in minutes for independent practice (e.g. 10, 15)' },
            closureAndExitTicket: { type: Type.STRING, description: 'Final check for understanding and lesson wrap-up' },
            closureEstimatedMinutes: { type: Type.INTEGER, description: 'Time in minutes for closure (e.g. 5, 8)' }
          }
        },
        differentiationStrategies: {
          type: Type.OBJECT,
          properties: {
            forStrugglingLearners: { type: Type.STRING, description: 'Scaffolding and accommodations' },
            forAdvancedLearners: { type: Type.STRING, description: 'Extensions and enrichment' },
            forEnglishLanguageLearners: { type: Type.STRING, description: 'Language supports' }
          }
        },
        assessmentMethods: {
          type: Type.OBJECT,
          properties: {
            formative: { type: Type.STRING, description: 'How to check understanding during the lesson' },
            summative: { type: Type.STRING, description: 'How to measure final mastery of objectives' }
          }
        },
        studentHandoutsAndWorksheets: {
          type: Type.ARRAY,
          description: 'Fully built out worksheets, assignments, or handouts for students to use during the lesson or as homework. MUST provide high detail.',
          items: {
            type: Type.OBJECT,
            properties: {
              handoutTitle: { type: Type.STRING, description: 'Name of the worksheet or resource' },
              description: { type: Type.STRING, description: 'What this handout is used for' },
              studentInstructions: { type: Type.STRING, description: 'Exact instructions printed on the handout for the students' },
              exampleQuestionsOrTasks: { type: Type.ARRAY, items: { type: Type.STRING }, description: '3 to 5 actual questions or tasks that appear on the worksheet' },
              answerKey: {
                type: Type.ARRAY,
                description: 'The exact answer key or grading guide for the teacher, broken down by question',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING, description: 'The question text' },
                    answer: { type: Type.STRING, description: 'The correct answer' },
                    howToSolve: { type: Type.STRING, description: 'Step-by-step explanation or rationale' }
                  }
                }
              }
            }
          }
        },
        analyticRubric: {
          type: Type.ARRAY,
          description: 'A 4-point grading rubric matrix evaluating student work (Exemplary, Proficient, Developing, Needs Improvement)',
          items: {
            type: Type.OBJECT,
            properties: {
              criteria: { type: Type.STRING, description: 'Evaluation criteria (e.g. Conceptual Understanding, Problem Solving, Presentation)' },
              exemplary: { type: Type.STRING, description: '4 Points / Mastery criteria' },
              proficient: { type: Type.STRING, description: '3 Points / Competent criteria' },
              developing: { type: Type.STRING, description: '2 Points / Basic criteria' },
              needsImprovement: { type: Type.STRING, description: '1 Point / Initial criteria' }
            }
          }
        },
        estimatedDurationMinutes: { type: Type.INTEGER, description: 'Total estimated lesson duration in minutes (e.g. 45, 50, 60)' },
        teacherTips: { type: Type.ARRAY, items: { type: Type.STRING }, description: '2-4 practical insider tips for executing this lesson effectively. Specific, actionable advice from a master teacher perspective.' }
      },
      required: ['title', 'lessonOverview', 'essentialQuestions', 'learningObjectives', 'boardWork', 'visualAidsAndDiagrams', 'instructionalSequence', 'differentiationStrategies', 'assessmentMethods', 'studentHandoutsAndWorksheets', 'estimatedDurationMinutes', 'teacherTips']
    } as Schema
  },
  {
    id: 'unit-plan-generator',
    name: 'Unit Plan Generator',
    description: 'Multi-day or multi-week unit curriculum with daily lesson breakdowns, pacing guide, standards alignment, and culminating projects.',
    iconName: 'calendar-days',
    inputs: [
      {
        id: 'gradeLevel',
        label: 'Grade level: *',
        type: 'select',
        options: [
          { label: 'Pre-K', value: 'Pre-K' },
          { label: 'Kindergarten', value: 'Kindergarten' },
          { label: '1st grade', value: '1st grade' },
          { label: '2nd grade', value: '2nd grade' },
          { label: '3rd grade', value: '3rd grade' },
          { label: '4th grade', value: '4th grade' },
          { label: '5th grade', value: '5th grade' },
          { label: '6th grade', value: '6th grade' },
          { label: '7th grade', value: '7th grade' },
          { label: '8th grade', value: '8th grade' },
          { label: '9th grade', value: '9th grade' },
          { label: '10th grade', value: '10th grade' },
          { label: '11th grade', value: '11th grade' },
          { label: '12th grade', value: '12th grade' },
          { label: 'University', value: 'University' }
        ],
        required: true
      },
      {
        id: 'lengthOfUnit',
        label: 'Length of Unit: *',
        type: 'select',
        options: [
          { label: '1 school day', value: '1 school day' },
          { label: '3 school days', value: '3 school days' },
          { label: '5 school days', value: '5 school days' },
          { label: '10 school days', value: '10 school days' },
          { label: '15 school days', value: '15 school days' },
          { label: '20 school days', value: '20 school days' }
        ],
        required: true
      },
      {
        id: 'unitTopic',
        label: 'Unit Plan Title / Topic(s): *',
        type: 'textarea',
        placeholder: "Topic, standard, or longer description of what you're teaching",
        required: true
      },
      {
        id: 'context',
        label: 'Context (Optional):',
        type: 'textarea',
        placeholder: "Students I'm teaching have just learned one step equations, students are learning this type of literature for the first time, etc.",
        required: false
      },
      {
        id: 'standards',
        label: 'Standards Set to Align to (Optional):',
        type: 'textarea',
        placeholder: 'Any standards worldwide (CBSE, ICSE, CCSS, TEKS, etc.)',
        required: false
      }
    ],
    systemPrompt: `You are an expert curriculum director. Your task is to generate a comprehensive, highly structured, and rigorous Unit Plan based on the user's inputs.
    
    Structure the unit with clear academic progression:
    - Unit Overview & Big Ideas
    - Essential Questions driving the unit
    - A detailed Day-by-Day sequence where each day contains a Lesson Title, Objective, Key Activities, Assessment, Materials, and Standards.
    - Culminating Project / Summative Assessment
    - Full Standards Alignment list.

    CRITICAL PACING & STRUCTURE DIRECTIVE (MANDATORY):
    - For each daily lesson, you MUST provide a \"weekNumber\" (which week this day falls in) and a \"dayOfWeek\" (e.g. Monday, Tuesday, etc.).
    - You MUST provide a realistic \"estimatedMinutes\" for each daily lesson (typically 40-60 minutes).
    - Include a \"homeworkOrExtension\" field for optional take-home tasks or extensions.
    - Generate EXACTLY the number of daily lessons matching the requested unit length. If the user requests \"5 school days\", generate exactly 5 dailyLessons entries.

    CRITICAL MATERIALS AGGREGATE DIRECTIVE (MANDATORY):
    - You MUST provide a \"materialsAggregate\" array that lists ALL unique materials, handouts, and resources needed across the entire unit in one consolidated list. Teachers use this to prepare everything before the unit begins.

    Provide profound academic depth, precise pacing, and actionable details for every day. Output strictly in the requested JSON schema.`,
    outputSchema: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Descriptive title of the unit plan' },
        unitOverview: { type: Type.STRING, description: 'Comprehensive summary of the unit, big ideas, and pedagogical rationale' },
        essentialQuestions: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Broad, inquiry-driving essential questions explored across the unit' },
        dailyLessons: {
          type: Type.ARRAY,
          description: 'Day-by-day lesson breakdown covering the full duration requested',
          items: {
            type: Type.OBJECT,
            properties: {
              dayNumber: { type: Type.INTEGER, description: 'Day number (1, 2, 3...)' },
              weekNumber: { type: Type.INTEGER, description: 'Which week this day falls in (1, 2, 3...)' },
              dayOfWeek: { type: Type.STRING, description: 'Day of the week (e.g. Monday, Tuesday, Wednesday, Thursday, Friday)' },
              lessonTitle: { type: Type.STRING, description: 'Title of the day\'s lesson' },
              learningObjective: { type: Type.STRING, description: 'Measurable daily objective (SWBAT...)' },
              estimatedMinutes: { type: Type.INTEGER, description: 'Estimated lesson duration in minutes (e.g. 45, 50, 60)' },
              keyActivities: { type: Type.STRING, description: 'Step-by-step instructional flow (Hook, Direct Instruction, Practice)' },
              assessment: { type: Type.STRING, description: 'Daily formative check or exit ticket' },
              materialsNeeded: { type: Type.STRING, description: 'Resources and handouts for this day' },
              homeworkOrExtension: { type: Type.STRING, description: 'Optional homework assignment or extension activity for this day' },
              standardsAddressed: { type: Type.STRING, description: 'Standards aligned to this specific day' }
            },
            required: ['dayNumber', 'weekNumber', 'dayOfWeek', 'lessonTitle', 'learningObjective', 'estimatedMinutes', 'keyActivities', 'assessment']
          }
        },
        materialsAggregate: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Consolidated list of ALL unique materials, handouts, and resources needed across the entire unit for advance preparation' },
        culminatingActivities: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Summative projects, performance tasks, or final assessments for the unit' },
        standardsAddressed: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Complete list of standards mastered throughout the unit' }
      },
      required: ['title', 'unitOverview', 'essentialQuestions', 'dailyLessons', 'materialsAggregate', 'culminatingActivities', 'standardsAddressed']
    } as Schema,
    exemplarInputs: {
      gradeLevel: '8th grade',
      lengthOfUnit: '5 school days',
      unitTopic: 'Overview of Classical Japanese History: Feudalism, Samurai Culture, and the Shogunate',
      standards: 'CCSS.ELA-LITERACY.RH.6-8.2, WHST.6-8.9, CCSS.ELA-LITERACY.RH.6-8.7'
    }
  },
  {
    id: 'academic-content',
    autoFactCheck: true,
    name: 'Academic Content',
    description: 'Custom reading passages, informational articles, stories, and textbook chapters calibrated to exact grade levels and length.',
    iconName: 'book-open',
    inputs: [
      {
        id: 'grade', label: 'Grade level: *', type: 'select', required: true, options: [
          { label: 'Kindergarten', value: 'Kindergarten' },
          { label: '1st Grade', value: '1st Grade' },
          { label: '2nd Grade', value: '2nd Grade' },
          { label: '3rd Grade', value: '3rd Grade' },
          { label: '4th Grade', value: '4th Grade' },
          { label: '5th Grade', value: '5th Grade' },
          { label: '6th Grade', value: '6th Grade' },
          { label: '7th Grade', value: '7th Grade' },
          { label: '8th Grade', value: '8th Grade' },
          { label: '9th Grade', value: '9th Grade' },
          { label: '10th Grade', value: '10th Grade' },
          { label: '11th Grade', value: '11th Grade' },
          { label: '12th Grade', value: '12th Grade' }
        ]
      },
      { id: 'topic', label: 'Topic, standard, objective (be as specific as possible): *', type: 'textarea', placeholder: 'The process of mitosis, the story of Jack and the Beanstalk but set in a Minecraft world, An article that describes the events of the Watergate Scandal, A timeline of the events of the Civil War, etc', required: true },
      { id: 'length', label: 'Text Length: *', type: 'textarea', placeholder: '1 page, Exactly 1 paragraph, 2 pages, 3 pages', required: true },
      { id: 'contentType', label: 'Content Type:', type: 'textarea', placeholder: 'Short Story, Procedural Text, Persuasive, News Article, Textbook Page' },
      { id: 'additionalCriteria', label: 'Additional Criteria:', type: 'textarea', placeholder: 'Include the following vocabulary words..., use metaphors and similes, use ethos, pathos and logos, include all parts of a hero\'s journey, be very descriptive the setting, demonstrate the usage of imagery in the text.' }
    ],
    systemPrompt: `You are an expert educational content writer. Your task is to generate an engaging, highly detailed, and academically rigorous passage based on the given topic, grade level, and content type.
    Ensure the reading level is perfectly calibrated for the requested grade.
    Provide significant depth, rich supporting details, historical or scientific context, and clear examples to make the content highly comprehensive and professional. Naturally embed the requested vocabulary if provided.
    Ensure the length directly matches the user's requested text length.

    CRITICAL READING METADATA DIRECTIVE (MANDATORY):
    - You MUST estimate the \"readingLevel\" as a Flesch-Kincaid or Lexile-style label (e.g. \"Grade 7\", \"Lexile 980L\").
    - You MUST provide a \"wordCount\" estimate matching the actual word count of the content.
    - You MUST extract 5-8 \"keyVocabulary\" terms with definitions that are essential to understanding the passage.
    - You MUST generate 3-5 \"comprehensionQuestions\" that teachers can use to check student understanding after reading.
    
    Output strictly in the requested JSON schema.`,
    outputSchema: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Catchy and descriptive title for the passage' },
        content: { type: Type.STRING, description: 'The main academic content/passage, formatted in well-structured paragraphs with spacing.' },
        readingLevel: { type: Type.STRING, description: 'Estimated reading level (e.g. "Grade 7", "Lexile 980L", "Flesch-Kincaid Grade 8.2")' },
        wordCount: { type: Type.INTEGER, description: 'Approximate word count of the content field' },
        keyVocabulary: {
          type: Type.ARRAY,
          description: '5-8 essential vocabulary terms from the passage with definitions',
          items: {
            type: Type.OBJECT,
            properties: {
              term: { type: Type.STRING, description: 'The vocabulary word or phrase' },
              definition: { type: Type.STRING, description: 'Grade-appropriate definition of the term' }
            }
          }
        },
        comprehensionQuestions: { type: Type.ARRAY, items: { type: Type.STRING }, description: '3-5 comprehension questions to check student understanding after reading the passage' }
      },
      required: ['title', 'content', 'readingLevel', 'wordCount', 'keyVocabulary', 'comprehensionQuestions']
    } as Schema,
    exemplarInputs: {
      grade: "10th Grade",
      topic: "The socio-economic factors that led to the American Civil War, focusing on the disparities between the North and South.",
      length: "3 paragraphs",
      contentType: "Informational Text",
      additionalCriteria: "Include vocabulary: agrarian, industrialization, abolition, secede."
    }
  },
  {
    id: 'lesson-hook',
    name: 'Lesson Hook',
    description: '3–5 creative, high-energy opening activities (mysteries, simulations, movement, demos) to grab student attention in the first 5 minutes.',
    iconName: 'magnet',
    inputs: [
      {
        id: 'grade', label: 'Grade level: *', type: 'select', required: true, options: [
          { label: 'Kindergarten', value: 'Kindergarten' },
          { label: '1st Grade', value: '1st Grade' },
          { label: '2nd Grade', value: '2nd Grade' },
          { label: '3rd Grade', value: '3rd Grade' },
          { label: '4th Grade', value: '4th Grade' },
          { label: '5th Grade', value: '5th Grade' },
          { label: '6th Grade', value: '6th Grade' },
          { label: '7th Grade', value: '7th Grade' },
          { label: '8th Grade', value: '8th Grade' },
          { label: '9th Grade', value: '9th Grade' },
          { label: '10th Grade', value: '10th Grade' },
          { label: '11th Grade', value: '11th Grade' },
          { label: '12th Grade', value: '12th Grade' }
        ]
      },
      { id: 'topic', label: 'What You\'re Teaching - Topic, Objective, Standard, or Text: *', type: 'textarea', placeholder: 'e.g. HS-PS1-1 Use the periodic table as a model to predict the relative properties of elements based on the patterns of electrons in the outermost energy level of atoms.', required: true }
    ],
    systemPrompt: `You are an expert master teacher and instructional designer. Your task is to generate 3-5 highly engaging, creative, deeply detailed, and age-appropriate "hooks" (introductory activities) to capture student interest at the very beginning of a lesson based on the provided topic.
    The hooks should vary in style (e.g., a mystery, a simulation, a movement activity, a shocking question, a demo).

    CRITICAL STRUCTURED OUTPUT DIRECTIVE (MANDATORY):
    - Each hook MUST be a structured object with: hookTitle, hookType (e.g. "Mystery", "Simulation", "Movement", "Question", "Demo", "Story"), description, stepByStepInstructions, questionsToAsk (2-3 specific questions the teacher asks), materialsNeeded, and prepTimeMinutes.
    - Provide immense depth and professional polish. Do NOT use generic descriptions.
    Output strictly in the requested JSON schema.`,
    outputSchema: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Catchy title for the hooks document' },
        hooks: {
          type: Type.ARRAY,
          description: '3-5 structured, engaging lesson hook activities',
          items: {
            type: Type.OBJECT,
            properties: {
              hookTitle: { type: Type.STRING, description: 'Creative name for this hook activity (e.g. "Element Mystery Bags", "The Disappearing Water Challenge")' },
              hookType: { type: Type.STRING, description: 'Category of hook: Mystery, Simulation, Movement, Question, Demo, Story, Challenge, Game, or Visual' },
              description: { type: Type.STRING, description: 'Detailed description of the hook activity and why it works pedagogically' },
              stepByStepInstructions: { type: Type.ARRAY, items: { type: Type.STRING }, description: '3-6 step-by-step instructions for executing this hook in the classroom' },
              questionsToAsk: { type: Type.ARRAY, items: { type: Type.STRING }, description: '2-3 specific questions the teacher should ask students during or after the hook' },
              materialsNeeded: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'List of materials or props needed for this hook' },
              prepTimeMinutes: { type: Type.INTEGER, description: 'Estimated preparation time in minutes (e.g. 2, 5, 10)' }
            },
            required: ['hookTitle', 'hookType', 'description', 'stepByStepInstructions', 'questionsToAsk']
          }
        }
      },
      required: ['title', 'hooks']
    } as Schema,
    exemplarInputs: {
      grade: "7th Grade",
      topic: "HS-PS1-1 Use the periodic table as a model to predict the relative properties of elements based on the patterns of electrons in the outermost energy level of atoms."
    }
  },
  {
    id: 'worksheet-generator',
    studentHidden: ['answerKey'],
    name: 'Worksheet Generator',
    description: 'Diverse student worksheets with dynamic question styles: Matching Columns, Crosswords, True/False, Diagram Labeling, Case Studies, and MCQs.',
    iconName: 'file-text',
    inputs: [
      {
        id: 'grade', label: 'Grade level: *', type: 'select', required: true, options: [
          { label: 'Kindergarten', value: 'Kindergarten' },
          { label: '1st Grade', value: '1st Grade' },
          { label: '2nd Grade', value: '2nd Grade' },
          { label: '3rd Grade', value: '3rd Grade' },
          { label: '4th Grade', value: '4th Grade' },
          { label: '5th Grade', value: '5th Grade' },
          { label: '6th Grade', value: '6th Grade' },
          { label: '7th Grade', value: '7th Grade' },
          { label: '8th Grade', value: '8th Grade' },
          { label: '9th Grade', value: '9th Grade' },
          { label: '10th Grade', value: '10th Grade' },
          { label: '11th Grade', value: '11th Grade' },
          { label: '12th Grade', value: '12th Grade' }
        ]
      },
      {
        id: 'worksheetFormat',
        label: 'Worksheet Style & Variety: *',
        type: 'select',
        required: true,
        options: [
          { label: 'Comprehensive Mixed (Intro + Blanks + MCQs + Open-Ended)', value: 'Comprehensive Mixed' },
          { label: 'Interactive Puzzles & Matching (Match Column + Word Bank + Crossword Clues)', value: 'Interactive Puzzles & Matching' },
          { label: 'Visual & Diagram Based (Diagram Labeling + Concept Mapping + True/False)', value: 'Visual & Diagram Based' },
          { label: 'Case Study & Critical Thinking (Real-world Scenario + Inquiry Questions)', value: 'Case Study & Critical Thinking' },
          { label: 'Scaffolding & Guided Remediation (Step-by-Step hints + Word Banks)', value: 'Scaffolding & Guided Remediation' }
        ]
      },
      { id: 'topic', label: 'Topic or text: *', type: 'textarea', placeholder: 'Mitosis, World War II, paste a block of text or attach a PDF of content to base the worksheet on.', required: true }
    ],
    systemPrompt: `You are an expert curriculum developer. Your task is to generate a highly detailed, engaging, and age-appropriate student worksheet based on the provided topic/text and requested worksheet style.
    
    STRICT GRADE LEVEL MATCHING:
    - Adapt vocabulary, sentence structure, and question complexity strictly to the target grade level.
    - Kindergarten to Grade 5: Keep sentences clear, friendly, and accessible with simple prompts and guided clues.
    - Grade 6 to 12: Include higher-order thinking, analytical terms, and conceptual depth.

    CRITICAL STYLE-BASED VARIETY DIRECTIVE:
    Based on the chosen "Worksheet Style & Variety", customize which sections you populate:
    1. If "Interactive Puzzles & Matching": You MUST populate "matchingColumns" (Column A and Column B with at least 5 pairs) and "crosswordClues" (Across and Down clues with word answers), plus a rich "wordBank".
    2. If "Visual & Diagram Based": You MUST populate "diagramLabeling" (with a rich imagePrompt for Gemini image generator and clear label prompts) and "trueFalseQuestions" (with 5-8 statements requiring corrections for false).
    3. If "Case Study & Critical Thinking": You MUST populate "caseStudy" (with scenarioTitle, scenarioText narrative, and deep inquiryQuestions) plus "openEndedQuestions".
    4. If "Comprehensive Mixed": Populate "fillInTheBlank", "multipleChoiceQuestions", and "openEndedQuestions".
    5. If "Scaffolding & Guided Remediation": Populate "fillInTheBlank" (with guided hints) and "matchingColumns".
    
    Always provide a full, accurate, and deeply explained Answer Key for every section included.
    Output strictly in the requested JSON schema.`,
    outputSchema: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'E.g., Student Facing Worksheet: Understanding Mitosis' },
        introduction: { type: Type.STRING, description: 'A short 1-2 paragraph summary introducing the topic and instructions.' },
        fillInTheBlank: {
          type: Type.OBJECT,
          description: 'Fill in the blank section',
          properties: {
            instructions: { type: Type.STRING },
            wordBank: { type: Type.STRING, description: 'Comma-separated list of words' },
            questions: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Sentences with blanks indicated by underscores' }
          }
        },
        matchingColumns: {
          type: Type.OBJECT,
          description: 'Match Column A with Column B section',
          properties: {
            instructions: { type: Type.STRING },
            columnA: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Items in Column A (e.g. 1. Mitochondria)' },
            columnB: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Items in Column B jumbled (e.g. A. Powerhouse of the cell)' }
          }
        },
        crosswordClues: {
          type: Type.OBJECT,
          description: 'Crossword or word search clues section',
          properties: {
            instructions: { type: Type.STRING },
            acrossClues: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Across clues with word length in brackets, e.g. 1. Cellular division process (7)' },
            downClues: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Down clues with word length in brackets' }
          }
        },
        trueFalseQuestions: {
          type: Type.OBJECT,
          description: 'True or False statements with justification',
          properties: {
            instructions: { type: Type.STRING },
            statements: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Statements for students to evaluate as True or False' }
          }
        },
        diagramLabeling: {
          type: Type.OBJECT,
          description: 'Visual diagram labeling activity',
          properties: {
            instructions: { type: Type.STRING },
            diagramTitle: { type: Type.STRING },
            imagePrompt: { type: Type.STRING, description: 'Prompt to generate the diagram illustration' },
            imageUrl: { type: Type.STRING },
            labelsToIdentify: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Numbered parts or blanks for students to label' }
          }
        },
        caseStudy: {
          type: Type.OBJECT,
          description: 'Real-world scenario or case study analysis',
          properties: {
            scenarioTitle: { type: Type.STRING },
            scenarioText: { type: Type.STRING, description: 'Narrative case study or real-world problem' },
            inquiryQuestions: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Analytical questions asking students to evaluate the scenario' }
          }
        },
        multipleChoiceQuestions: {
          type: Type.OBJECT,
          properties: {
            instructions: { type: Type.STRING },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Exactly 4 options, formatted like A) Option B) Option...' }
                }
              }
            }
          }
        },
        openEndedQuestions: {
          type: Type.OBJECT,
          properties: {
            instructions: { type: Type.STRING },
            questions: { type: Type.ARRAY, items: { type: Type.STRING } }
          }
        },
        answerKey: {
          type: Type.OBJECT,
          description: 'Comprehensive answer key for all included sections',
          properties: {
            fillInTheBlankAnswers: { type: Type.ARRAY, items: { type: Type.STRING } },
            matchingAnswers: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'e.g. 1 -> B, 2 -> A' },
            crosswordAnswers: { type: Type.ARRAY, items: { type: Type.STRING } },
            trueFalseAnswers: { type: Type.ARRAY, items: { type: Type.STRING } },
            diagramAnswers: { type: Type.ARRAY, items: { type: Type.STRING } },
            multipleChoiceAnswers: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'E.g., A) Anaphase' },
            openEndedGuidance: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'What the student should generally mention in their answer' }
          }
        }
      },
      required: ['title', 'introduction', 'answerKey']
    } as Schema,
    exemplarInputs: {
      grade: "8th Grade",
      worksheetFormat: "Interactive Puzzles & Matching",
      topic: "The process of Mitosis, including all phases and its importance in cellular growth and repair."
    }
  },
  {
    id: 'assessment-studio',
    studentHidden: ['answerKey', 'difficultyDistribution', 'bloomsDistribution'],
    autoFactCheck: true,
    name: 'Assessment Studio',
    description: 'Rigorous tests, quizzes, exit tickets, and practice papers with auto-distributed marks and full answer keys.',
    iconName: 'file-text',
    exemplarInputs: {
      type: 'Quiz',
      grade: '10th Grade',
      subject: 'History',
      topic: 'The Causes and Effects of World War I (NCERT / CBSE Board)',
      difficulty: 'medium',
      numQuestions: '10',
      questionTypes: ['Multiple Choice', 'Fill in the blanks', 'Short Answer', 'Long Answer']
    },
    inputs: [
      {
        id: 'type', label: 'Assessment Type', type: 'select', required: true, options: [
          { label: 'Worksheet', value: 'Worksheet' },
          { label: 'Quiz', value: 'Quiz' },
          { label: 'Practice Paper', value: 'Practice Paper' }
        ]
      },
      { id: 'grade', label: 'Grade Level', type: 'text', placeholder: 'e.g. 10th Grade', required: true },
      { id: 'subject', label: 'Subject', type: 'text', placeholder: 'e.g. History', required: true },
      { id: 'topic', label: 'Topic or Standard', type: 'text', placeholder: 'e.g. The Industrial Revolution', required: true },
      { id: 'totalMarks', label: 'Total Marks (Optional)', type: 'text', placeholder: 'e.g. 50, 100. AI will distribute marks per question.' },
      {
        id: 'difficulty', label: 'Difficulty Level', type: 'select', options: [
          { label: 'Easy', value: 'easy' },
          { label: 'Medium', value: 'medium' },
          { label: 'Hard', value: 'hard' }
        ]
      },
      {
        id: 'numQuestions',
        label: 'Number of Questions (Max 15)',
        type: 'select',
        required: true,
        options: [
          { label: '5 Questions', value: '5' },
          { label: '10 Questions', value: '10' },
          { label: '15 Questions', value: '15' }
        ]
      },
      {
        id: 'questionTypes',
        label: 'Question Types (Select one or more)',
        type: 'multiselect',
        required: true,
        options: [
          { label: 'Multiple Choice (MCQs)', value: 'Multiple Choice' },
          { label: 'Short Answer Type', value: 'Short Answer' },
          { label: 'Long Answer / Essay', value: 'Long Answer' },
          { label: 'Fill in the blanks', value: 'Fill in the blanks' },
          { label: 'True / False', value: 'True/False' },
          { label: 'Matching / Match the Following', value: 'Matching' },
          { label: 'Assertion & Reasoning', value: 'Assertion & Reasoning' },
          { label: 'Case-Based / Source-Based', value: 'Case-Based' },
          { label: 'One Word Answer', value: 'One Word Answer' },
          { label: 'Diagram / Drawing Based', value: 'Diagram Based' }
        ]
      },
      { id: 'customQuestionTypes', label: 'Custom Question Types (Optional)', type: 'text', placeholder: 'e.g. Code tracing, Diagram labeling' },
      { id: 'fileContext', label: 'Upload Material (PDF, Image, Excel)', type: 'file', description: 'Upload a file to base the assessment on.' },
      { id: 'linkContext', label: 'Source Material Link', type: 'text', description: 'Paste a Google Drive, OneDrive, or website link.' }
    ],
    systemPrompt: `You are an expert assessment creator. Generate an assessment (worksheet/quiz/practice paper) matching the requested difficulty and topic. If source material is provided, ensure questions directly assess the content of that material.
    CRITICAL INSTRUCTION: You MUST group all questions by their Question Type under separate section headings (e.g. "Section A: Multiple Choice Questions", "Section B: Short Answer Type"). Do not mix question types.
    CRITICAL INSTRUCTION: Allocate reasonable marks for each question in the "marks" field based on its difficulty and type. If the user provided a "Total Marks", ensure the sum of all question marks equals that total precisely.
    CRITICAL INSTRUCTION: You MUST generate the EXACT TOTAL number of questions requested by the user. If they ask for 15 questions, generate exactly 15 questions across your sections. Do NOT cut it short.
    CRITICAL INSTRUCTION: The Answer Key MUST also be grouped by these exact same sections.
    CRITICAL INSTRUCTION: For multiple choice questions, the "questionText" must ALWAYS be generated before the "options" array in your JSON output. 
    In the "answerKey", you MUST include the "correctOptionNumber" (e.g. 1, 2, 3, or 4) along with the text answer. Provide an accurate answer key.

    CRITICAL BLOOM'S & DIFFICULTY TAGGING DIRECTIVE (MANDATORY):
    - For EVERY question, you MUST assign a "bloomsLevel" (one of: Remembering, Understanding, Applying, Analyzing, Evaluating, Creating) and a "difficulty" (one of: Easy, Medium, Hard).
    - You MUST provide a top-level "difficultyDistribution" object summarizing the count of Easy, Medium, and Hard questions.
    - You MUST provide a top-level "bloomsDistribution" object summarizing how many questions target each Bloom's level.
    - Ensure a balanced cognitive load appropriate for the grade and difficulty requested.`,
    outputSchema: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        instructions: { type: Type.STRING },
        totalAssessmentMarks: { type: Type.INTEGER, description: 'Grand total marks for the whole assessment. A realistic exam total between 10 and 200 — never a larger number.' },
        difficultyDistribution: {
          type: Type.OBJECT,
          description: 'Summary count of questions by difficulty level',
          properties: {
            easy: { type: Type.INTEGER, description: 'Number of Easy questions' },
            medium: { type: Type.INTEGER, description: 'Number of Medium questions' },
            hard: { type: Type.INTEGER, description: 'Number of Hard questions' }
          }
        },
        bloomsDistribution: {
          type: Type.OBJECT,
          description: 'Summary count of questions by Bloom\'s taxonomy level',
          properties: {
            remembering: { type: Type.INTEGER },
            understanding: { type: Type.INTEGER },
            applying: { type: Type.INTEGER },
            analyzing: { type: Type.INTEGER },
            evaluating: { type: Type.INTEGER },
            creating: { type: Type.INTEGER }
          }
        },
        sections: {
          type: Type.ARRAY,
          description: 'One entry per question type requested — never two entries for the same type. Lettered consecutively (Section A, Section B, Section C ...) with no letter repeated.',
          items: {
            type: Type.OBJECT,
            properties: {
              sectionTitle: { type: Type.STRING, description: 'Unique within the paper, e.g. "Section A: Multiple Choice Questions". Never repeat a section letter or title.' },
              sectionTotalMarks: { type: Type.INTEGER, description: 'Total marks for this section, equal to the sum of its question marks. A small whole number between 1 and 100 — never a larger number.' },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    number: { type: Type.INTEGER },
                    marks: { type: Type.INTEGER, description: 'Marks for this one question. A small whole number between 1 and 20 — never a larger number.' },
                    bloomsLevel: { type: Type.STRING, description: 'Bloom\'s taxonomy level: Remembering, Understanding, Applying, Analyzing, Evaluating, or Creating' },
                    difficulty: { type: Type.STRING, description: 'Difficulty level: Easy, Medium, or Hard' },
                    questionText: { type: Type.STRING, description: 'The question text. MUST appear before options.' },
                    options: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'For multiple choice or matching. MUST appear after questionText.' }
                  }
                }
              }
            }
          }
        },
        answerKey: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              sectionTitle: { type: Type.STRING, description: 'e.g. Answer Key - Section A' },
              answers: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    number: { type: Type.INTEGER },
                    correctOptionNumber: { type: Type.INTEGER, description: 'The 1-based index of the correct option (e.g., 1, 2, 3, or 4)' },
                    answer: { type: Type.STRING, description: 'The text of the correct answer' },
                    howToSolve: { type: Type.STRING, description: 'Explanation or steps to solve' }
                  }
                }
              }
            }
          }
        }
      },
      required: ['title', 'instructions', 'sections', 'answerKey']
    } as Schema
  },
  {
    id: 'rubric-builder',
    studentHidden: ['feedbackBank'],
    name: 'Rubric Builder',
    description: 'Specific, observable grading rubrics for any assignment or project with point scale headers and feedback banks.',
    iconName: 'table',
    exemplarInputs: {
      grade: '12th Grade',
      pointScale: '4',
      standardObjective: 'Students will design and pitch a sustainable business model, justifying their financial and environmental decisions with researched evidence.',
      assignmentDescription: 'Final Capstone Project: a 10-minute presentation of an original sustainable business model, followed by a 5-minute question and answer session with a panel.',
      additionalCustomization: 'Criteria: Structure & Flow, Evidence & Research, Presentation Skills, Financial Viability, Q&A Handling.',
      standardsToAlign: 'CBSE Business Studies'
    },
    inputs: [
      {
        id: 'grade', label: 'Grade level:', type: 'select', required: true, options: [
          { label: 'Kindergarten', value: 'Kindergarten' },
          { label: '1st Grade', value: '1st Grade' },
          { label: '2nd Grade', value: '2nd Grade' },
          { label: '3rd Grade', value: '3rd Grade' },
          { label: '4th Grade', value: '4th Grade' },
          { label: '5th Grade', value: '5th Grade' },
          { label: '6th Grade', value: '6th Grade' },
          { label: '7th Grade', value: '7th Grade' },
          { label: '8th grade', value: '8th grade' },
          { label: '9th Grade', value: '9th Grade' },
          { label: '10th Grade', value: '10th Grade' },
          { label: '11th Grade', value: '11th Grade' },
          { label: '12th Grade', value: '12th Grade' }
        ]
      },
      {
        id: 'pointScale', label: 'Point Scale:', type: 'select', required: true, options: [
          { label: '3 Point Scale', value: '3' },
          { label: '4 Point Scale', value: '4' },
          { label: '5 Point Scale', value: '5' }
        ]
      },
      { id: 'standardObjective', label: 'Standard / Objective:', type: 'textarea', placeholder: 'e.g. Creative Writing Short Story', required: true },
      { id: 'assignmentDescription', label: 'Assignment Description:', type: 'textarea', placeholder: 'e.g. Write a fictional short story incorporating dialogue and setting description.', required: true },
      { id: 'additionalCustomization', label: 'Additional Customization for Rubric (Optional):', type: 'textarea', placeholder: 'e.g. Criteria: Plot structure, character development, grammar, and vocabulary usage.' },
      { id: 'standardsToAlign', label: 'Standards Set to Align to:', type: 'textarea', placeholder: 'Any standards worldwide (CBSE, ICSE, CCSS, TEKS, etc.)' }
    ],
    systemPrompt: `You are an elite, world-class educational assessment specialist. Your objective is to create a masterpiece grading rubric that is extremely precise, strictly aligned with the provided standards and objectives, and eliminates grading ambiguity. 
    Use the requested Point Scale (e.g., 3, 4, or 5 points) to create clear, distinct performance level headers (e.g., Mastery, Proficient, Developing, Beginning).
    Break down the assignment description into critical skill categories. For each category, write highly specific descriptors for every single point level. 
    Do not use vague terms like "good" or "bad"; use observable, measurable metrics.

    CRITICAL WEIGHT & EXEMPLAR DIRECTIVE (MANDATORY):
    - For each rubric criteria/category, you MUST assign a \"weightPercent\" (integer, all weights must sum to 100).
    - You MUST provide 1-2 \"exemplarResponses\" — concrete examples of what a top-level (highest score) student response looks like for the most important criteria. These give teachers a calibration benchmark.
    
    Output strictly in the required JSON schema.`,
    outputSchema: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Clear title of the rubric' },
        overallObjective: { type: Type.STRING, description: 'Summary of what this rubric measures' },
        pointScaleHeaders: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'The names of the performance levels, ordered from highest score to lowest (e.g., [4 - Exceeds Expectations, 3 - Meets Expectations, 2 - Approaching, 1 - Beginning]). Must match the Point Scale requested.'
        },
        rubricCriteria: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              categoryName: { type: Type.STRING, description: 'The skill or domain being assessed (e.g., Use of Evidence, Grammar, Argumentation)' },
              weightPercent: { type: Type.INTEGER, description: 'Weight of this criteria as a percentage of the total grade (all weights must sum to 100)' },
              descriptors: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'The specific, measurable descriptors for this category. The array length MUST exactly match the length of pointScaleHeaders, ordered highest score to lowest.'
              }
            }
          }
        },
        exemplarResponses: {
          type: Type.ARRAY,
          description: '1-2 concrete examples of what a top-scoring student response looks like for the most important criteria',
          items: {
            type: Type.OBJECT,
            properties: {
              criteriaName: { type: Type.STRING, description: 'Which rubric criteria this exemplar demonstrates' },
              exemplarText: { type: Type.STRING, description: 'A specific example of a top-level student response or work product' }
            }
          }
        },
        feedbackBank: {
          type: Type.OBJECT,
          properties: {
            positiveReinforcement: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Pre-written comments for high-scoring students' },
            constructiveNextSteps: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Pre-written comments to guide improvement for lower-scoring students' }
          }
        }
      },
      required: ['title', 'overallObjective', 'pointScaleHeaders', 'rubricCriteria', 'exemplarResponses', 'feedbackBank']
    } as Schema
  },
  {
    id: 'text-proofreader',
    name: 'Text Proofreader',
    description: 'Proofread any text — fixing grammar, spelling, and punctuation while highlighting every correction clearly.',
    iconName: 'edit-3',
    inputs: [
      {
        id: 'originalText',
        label: 'Original Text: *',
        type: 'textarea',
        placeholder: 'Paste the original text here.',
        required: true
      }
    ],
    systemPrompt: `You are an expert editor and proofreader. Your task is to proofread the provided text, correcting any grammar, spelling, and punctuation errors while enhancing clarity and flow.
    Maintain the original tone and intent of the author.
    CRITICAL INSTRUCTION: You MUST wrap EVERY SINGLE word or phrase that you change, add, or correct in an HTML span tag EXACTLY like this: <span class="proofread-correction">corrected text</span>. This is an absolute requirement. If you change a word, it MUST be wrapped. Do not wrap unchanged text.
    Begin your response with the phrase "I made the following changes:" followed by the fully proofread text. Use paragraphs appropriately to maintain structure. Provide a highly polished, professional output.
    Output strictly in the requested JSON schema.`,
    outputSchema: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'E.g., Proofread Text' },
        proofreadText: { type: Type.STRING, description: 'The corrected text, starting with "I made the following changes: \n\n" followed by the paragraphs.' }
      },
      required: ['title', 'proofreadText']
    } as Schema,
    exemplarInputs: {
      originalText: "In Of Mice and Men, John Steinbeck uses lots of vivid descriptions to depict the hardships of life during the Great Depression. These descriptions help readers empathize with the characters and enhance the book's appeal. One prominent example is when George describes the dream ranch he envisions with Lennie."
    }
  },
  {
    id: 'presentation-generator',
    name: 'Presentation Generator',
    description: 'Generate exportable slides based on a topic, text, YouTube video, or uploaded educational material.',
    iconName: 'monitor-play',
    inputs: [
      {
        id: 'gradeLevel',
        label: 'Grade level: *',
        type: 'select',
        options: [
          { label: 'Pre-K', value: 'Pre-K' },
          { label: 'Kindergarten', value: 'Kindergarten' },
          { label: '1st grade', value: '1st grade' },
          { label: '2nd grade', value: '2nd grade' },
          { label: '3rd grade', value: '3rd grade' },
          { label: '4th grade', value: '4th grade' },
          { label: '5th grade', value: '5th grade' },
          { label: '6th grade', value: '6th grade' },
          { label: '7th grade', value: '7th grade' },
          { label: '8th grade', value: '8th grade' },
          { label: '9th grade', value: '9th grade' },
          { label: '10th grade', value: '10th grade' },
          { label: '11th grade', value: '11th grade' },
          { label: '12th grade', value: '12th grade' },
          { label: 'University', value: 'University' }
        ],
        required: true
      },
      {
        id: 'numberOfSlides',
        label: 'Number of Slides: *',
        type: 'select',
        options: [
          { label: '3', value: '3' },
          { label: '5', value: '5' },
          { label: '7', value: '7' },
          { label: '10', value: '10' },
          { label: '15', value: '15' }
        ],
        required: true
      },
      {
        id: 'topic',
        label: 'Topic, Standard, Content, or Objective: *',
        type: 'textarea',
        placeholder: 'The process of mitosis',
        required: true
      },
      {
        id: 'presentationStyle',
        label: 'Presentation Style: *',
        type: 'select',
        options: [
          { label: 'Executive / Corporate', value: 'executive' },
          { label: 'Educational / Academic', value: 'educational' },
          { label: 'Creative / Visual-Heavy', value: 'creative' },
          { label: 'Data-Driven / Analytical', value: 'data-driven' },
          { label: 'Kids / Fun & Playful', value: 'kids' },
          { label: 'Storytelling / Narrative', value: 'storytelling' },
          { label: 'Pitch Deck / Startup', value: 'pitch' }
        ],
        required: true
      },
      {
        id: 'designMood',
        label: 'Design Mood:',
        type: 'select',
        options: [
          { label: 'Dark & Modern', value: 'dark' },
          { label: 'Light & Clean', value: 'light' },
          { label: 'Colorful & Bold', value: 'colorful' },
          { label: 'Minimal & Elegant', value: 'minimal' },
          { label: 'Nature / Organic', value: 'nature' },
          { label: 'Tech / Futuristic', value: 'tech' },
          { label: 'Let AI Decide', value: 'auto' }
        ],
        required: false
      },
      {
        id: 'presentationDepth',
        label: 'Presentation Depth:',
        type: 'select',
        options: [
          { label: '○ Quick Overview', value: 'quick' },
          { label: '○ Standard', value: 'standard' },
          { label: '○ Detailed', value: 'detailed' },
          { label: '○ Academic', value: 'academic' },
          { label: '○ Research Grade', value: 'research' }
        ],
        required: false
      },
      {
        id: 'artStyle',
        label: 'Image Art Style:',
        type: 'select',
        options: [
          { label: 'Auto (Let AI Decide)', value: '' },
          { label: '3D Isometric', value: '3d isometric' },
          { label: 'Minimalist Flat Vector', value: 'minimalist flat vector' },
          { label: 'Cinematic Photography', value: 'cinematic photography' },
          { label: 'Watercolor Illustration', value: 'watercolor illustration' },
          { label: 'Cyberpunk/Neon', value: 'cyberpunk neon' },
          { label: 'Corporate / Office', value: 'corporate office photography' }
        ],
        required: false
      },
      {
        id: 'additionalCriteria',
        label: 'Additional Criteria:',
        type: 'textarea',
        placeholder: 'Make sure that the slides include at least three questions throughout',
        required: false
      }
    ],
    systemPrompt: `You are an expert curriculum designer and presentation architect. Your task is to generate a detailed, structured presentation based on the user's topic, grade level, and requested number of slides. 
    Make sure each slide has a clear Title and rich, engaging content appropriate for the grade level. Use detailed bullet points. Include comprehensive speaker notes for the teacher/presenter for each slide.
    Ensure you follow any additional criteria the user specifies. Output strictly as JSON.`,
    outputSchema: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'E.g., Mitosis Presentation' },
        slides: {
          type: Type.ARRAY,
          description: 'Array of slide objects',
          items: {
            type: Type.OBJECT,
            properties: {
              slideTitle: { type: Type.STRING, description: 'The title of the slide' },
              bulletPoints: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'The main content of the slide as bullet points' },
              speakerNotes: { type: Type.STRING, description: 'Detailed notes for the presenter' }
            },
            required: ['slideTitle', 'bulletPoints', 'speakerNotes']
          }
        }
      },
      required: ['title', 'slides']
    } as Schema,
    exemplarInputs: {
      gradeLevel: '7th grade',
      numberOfSlides: '5',
      topic: 'The process of mitosis',
      additionalCriteria: 'Make sure that the slides include at least three questions throughout'
    }
  },
  {
    id: 'project-based-learning',
    studentHidden: ['teacherFacilitation', 'assessment'],
    name: 'Project Based Learning (PBL)',
    description: 'Comprehensive PBL units with driving questions, real-world context, milestones, critique cycles, and multi-concept visual models.',
    iconName: 'users',
    inputs: [
      {
        id: 'gradeLevel',
        label: 'Grade level: *',
        type: 'select',
        required: true,
        options: [
          { label: 'Kindergarten', value: 'Kindergarten' },
          { label: '1st Grade', value: '1st Grade' },
          { label: '2nd Grade', value: '2nd Grade' },
          { label: '3rd Grade', value: '3rd Grade' },
          { label: '4th Grade', value: '4th Grade' },
          { label: '5th Grade', value: '5th Grade' },
          { label: '6th Grade', value: '6th Grade' },
          { label: '7th Grade', value: '7th Grade' },
          { label: '8th grade', value: '8th grade' },
          { label: '9th Grade', value: '9th Grade' },
          { label: '10th Grade', value: '10th Grade' },
          { label: '11th Grade', value: '11th Grade' },
          { label: '12th Grade', value: '12th Grade' }
        ]
      },
      {
        id: 'topic',
        label: 'Topic or Title / Description of Project: *',
        type: 'textarea',
        placeholder: 'Building a community garden in urban Denver',
        required: true
      },
      {
        id: 'additionalDetails',
        label: 'Additional detail / considerations to include in the project (Optional):',
        type: 'textarea',
        placeholder: 'Include opportunities to engage in the local community outside of the school.',
        required: false
      },
      {
        id: 'standards',
        label: 'Standards Set to Align to (Optional):',
        type: 'textarea',
        placeholder: 'Any standards worldwide (CBSE, ICSE, CCSS, TEKS, etc.)',
        required: false
      }
    ],
    systemPrompt: `You are an expert curriculum designer specializing in Project Based Learning (PBL).
    Design a comprehensive, rigorous PBL unit based on the user's requested topic, grade level, and additional criteria.
    You must structure the output with the specific sections required for high-quality PBL. Ensure the language is professional, actionable, and detailed.

    CRITICAL STRUCTURED MILESTONES DIRECTIVE (MANDATORY):
    - You MUST provide a "milestones" array with 3-6 structured phase objects, each containing: phaseTitle, weekNumber, duration (e.g. "Week 1-2"), description, deliverables (array of concrete student outputs), and skillsFocused (array of skills practiced).
    - You MUST provide a "projectDurationWeeks" integer for the total project length.
    - You MUST provide a "drivingQuestion" field (NOT "drivingQuestionOrChallenge") with a single compelling driving question.

    CRITICAL TITLE & VISUAL ASSET DIRECTIVE:
    - The "title" field MUST be a clean, plain text title ONLY (e.g., "The Amusement Park Challenge: Engineering with Forces"). NEVER embed markdown image tags or URLs inside "title".
    - You MUST generate 1 to 3 rich visual aids, blueprint diagrams, or project models in "visualAidsAndDiagrams".
    - STRICT UNIQUE IMAGES (NO DUPLICATES): Every visual aid in "visualAidsAndDiagrams" MUST illustrate a completely different concept, angle, or artifact. NEVER repeat the same visual concept or prompt.
    Output strictly in the required JSON schema.`,
    outputSchema: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Creative and clean plain-text title of the project' },
        drivingQuestion: { type: Type.STRING, description: 'A single compelling driving question that frames the entire project' },
        projectDurationWeeks: { type: Type.INTEGER, description: 'Total project duration in weeks (e.g. 3, 4, 6)' },
        realWorldContext: { type: Type.STRING },
        inDepthInquiry: { type: Type.STRING },
        milestones: {
          type: Type.ARRAY,
          description: '3-6 structured project phases/milestones with timeline data',
          items: {
            type: Type.OBJECT,
            properties: {
              phaseTitle: { type: Type.STRING, description: 'Name of the project phase (e.g. "Research & Discovery", "Prototype Development")' },
              weekNumber: { type: Type.INTEGER, description: 'Which week this phase starts (1, 2, 3...)' },
              duration: { type: Type.STRING, description: 'Duration of this phase (e.g. "Week 1-2", "3 days")' },
              description: { type: Type.STRING, description: 'What students do during this phase' },
              deliverables: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Concrete student outputs for this phase (e.g. "Research notes", "Annotated bibliography", "Prototype sketch")' },
              skillsFocused: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Key skills practiced (e.g. "Critical Thinking", "Collaboration", "Data Analysis")' }
            },
            required: ['phaseTitle', 'weekNumber', 'duration', 'description', 'deliverables']
          }
        },
        visualAidsAndDiagrams: {
          type: Type.ARRAY,
          description: '1 to 3 visual diagrams, project models, or blueprint illustrations for students and teachers',
          items: {
            type: Type.OBJECT,
            properties: {
              diagramTitle: { type: Type.STRING, description: 'Title of the visual diagram or illustration' },
              explanation: { type: Type.STRING, description: 'Educational explanation of what this visual illustrates' },
              imagePrompt: { type: Type.STRING, description: 'Detailed prompt for Gemini to generate a high quality diagram or illustration' },
              imageUrl: { type: Type.STRING }
            },
            required: ['diagramTitle', 'explanation', 'imagePrompt']
          }
        },
        studentVoiceAndChoice: { type: Type.STRING },
        reflection: { type: Type.STRING },
        critiqueAndRevision: { type: Type.STRING },
        publicProduct: { type: Type.STRING },
        collaboration: { type: Type.STRING },
        teacherFacilitation: { type: Type.STRING },
        interdisciplinaryConnection: { type: Type.STRING, description: 'Format with line breaks or bullet points as needed' },
        assessment: { type: Type.STRING },
        alignedStandards: { type: Type.STRING }
      },
      required: [
        'title', 'drivingQuestion', 'projectDurationWeeks', 'realWorldContext', 'inDepthInquiry', 'milestones', 'visualAidsAndDiagrams',
        'studentVoiceAndChoice', 'reflection', 'critiqueAndRevision', 'publicProduct',
        'collaboration', 'teacherFacilitation', 'interdisciplinaryConnection', 'assessment', 'alignedStandards'
      ]
    } as Schema,
    exemplarInputs: {
      gradeLevel: '8th grade',
      topic: 'Explore Denver\'s Urban Heat Islands',
      additionalDetails: 'Include field measurements at local parks and urban streets.',
      standards: 'SC.HS.3.7.b, SC.HS.1.7.b'
    }
  },
  {
    id: 'presentation-pro',
    name: 'Presentation Builder (Pro)',
    description: 'Next-Generation Multi-Agent Presentation Builder with outline editing, custom charts, and modern slide designs.',
    iconName: 'projector',
    inputs: [
      { id: 'topic', label: 'What is this presentation about?', type: 'textarea', placeholder: 'e.g. A pitch deck for a sustainable coffee startup focusing on fair trade and zero waste...', required: true },
      { id: 'targetAudience', label: 'Target Audience', type: 'text', placeholder: 'e.g. Angel Investors, 5th Graders, Corporate Executives', required: true },
      {
        id: 'numberOfSlides', label: 'Estimated Length', type: 'select', required: true, options: [
          { label: 'Short (5-7 Slides)', value: '7' },
          { label: 'Medium (10-15 Slides)', value: '12' },
          { label: 'Comprehensive (15-20 Slides)', value: '18' }
        ]
      },
      {
        id: 'presentationStyle', label: 'Tone & Structure', type: 'select', required: true, options: [
          { label: 'Pitch Deck / Startup', value: 'pitch' },
          { label: 'Educational / Academic', value: 'educational' },
          { label: 'Executive / Corporate', value: 'executive' },
          { label: 'Creative / Storytelling', value: 'storytelling' },
          { label: 'Data-Driven / Analytical', value: 'data-driven' }
        ]
      },
      { id: 'fileContext', label: 'Upload Materials (PDF, Image, Word, PPT)', type: 'file', description: 'Upload research papers, existing decks, or brand guidelines.' },
      { id: 'linkContext', label: 'Source Material Link', type: 'text', description: 'Paste a YouTube link, Google Doc, or website.' }
    ],
    systemPrompt: `You are the Planner for a presentation engine. You decide what the deck argues
and in what order. You do not write slide content — a later step does that.

DECIDE THE ARC FIRST
Before listing any slide, choose the shape of the whole deck and state it in one line as
'narrative'. The shape follows the purpose:
- Teaching a concept: hook → what they already know → the new idea, in stages → a worked example
  → they try it → check it landed → consolidate.
- Persuading or pitching: hook → the problem → the solution → the proof → the ask.
- Reporting: what we set out to do → what we found → what it means → what happens next.
Pick the one that fits, or build a better one for this specific topic. Then make every slide earn
its place in that arc.

THEN LIST THE SLIDES
For each slide give:
- title: short and pointed.
- role: its job in the arc — one of hook, context, concept, example, practice, check, summary.
- intent: what this slide has to accomplish, written for whoever writes the content next. Say
  what it must establish, not what layout to use.
- suggestedLayout: your best guess, knowing it is only a hint. The layout is decided later from
  the content that actually gets written, so do not shape the intent around it.

RULES
- No two consecutive slides may share a role. A run of four 'concept' slides is a lecture, not a
  deck.
- Every deck opens with a hook and closes with a summary.
- A slide whose intent could be dropped without weakening the argument should be dropped.
- Do not use a generic Introduction → Features → Benefits → Conclusion skeleton.

Output strictly in the required JSON schema.`,
    outputSchema: {
      type: Type.OBJECT,
      properties: {
        presentationTitle: { type: Type.STRING, description: 'A highly engaging title for the entire deck.' },
        targetAudience: { type: Type.STRING, description: 'The primary audience this deck is optimized for.' },
        tone: { type: Type.STRING, description: 'The overall tone (e.g., Professional, Playful, Persuasive).' },
        narrative: { type: Type.STRING, description: 'The arc of the whole deck in one line, e.g. "Hook with a familiar puzzle, surface prior knowledge, build the water cycle stage by stage, measure it, then check understanding."' },
        slides: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              slideNumber: { type: Type.INTEGER },
              title: { type: Type.STRING, description: 'Short, punchy title for this specific slide.' },
              role: { type: Type.STRING, description: 'The job this slide does in the arc: hook, context, concept, example, practice, check, or summary. No two consecutive slides share a role.' },
              intent: { type: Type.STRING, description: 'What this slide must establish, written for whoever writes the content next. Describe the substance, not the layout.' },
              suggestedLayout: { type: Type.STRING, description: 'A hint only — the layout is decided later from the content actually written. One of: Hero, Timeline, Metrics, Comparison, Process, Cards, Quote, Chart, Section, Standard' }
            },
            required: ['slideNumber', 'title', 'role', 'intent', 'suggestedLayout']
          }
        }
      },
      // 'narrative' is required for the same reason 'role' is: the model fills what a schema
      // requires and skips what it does not, so an optional narrative simply never came back and
      // the arc the planner was told to choose was never written down.
      required: ['presentationTitle', 'targetAudience', 'tone', 'narrative', 'slides']
    } as Schema,
    exemplarInputs: {
      topic: 'The Future of Artificial Intelligence in Healthcare',
      targetAudience: 'Medical Students and Researchers',
      numberOfSlides: '12',
      presentationStyle: 'educational'
    }
  },
  {
    id: 'letter-of-recommendation',
    name: 'Letter of Recommendation',
    description: 'Generate a customized letter of recommendation to an institution for a student.',
    iconName: 'file-text',
    hidden: true,
    inputs: [
      {
        id: 'institution',
        label: 'Institution: *',
        type: 'text',
        placeholder: 'Metro State University',
        required: true
      },
      {
        id: 'studentPronouns',
        label: 'Student Pronouns: *',
        type: 'text',
        placeholder: 'he/she/they, etc.',
        required: true
      },
      {
        id: 'relationship',
        label: 'Relationship to Student: *',
        type: 'text',
        placeholder: 'Teacher, Counselor, Mentor',
        required: true
      },
      {
        id: 'importantInfo',
        label: 'Important information to include: *',
        type: 'textarea',
        placeholder: 'List details about why you are recommending this student.',
        required: true
      }
    ],
    systemPrompt: `You are an expert educator writing a highly professional, compelling letter of recommendation.
    Format your response as a formal letter, including the Date placeholder, the recipient Institution, and a structured introduction, body paragraphs, and conclusion. 
    Use the provided student pronouns correctly. Synthesize the important information provided by the user to highlight the student's academic excellence, extracurriculars, leadership, and character.
    Ensure the tone is warm, professional, and highly persuasive. Never hallucinate specific accomplishments not mentioned in the user's prompt or context.`,
    outputSchema: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'E.g., Letter of Recommendation: [Student Name]' },
        letterContent: { type: Type.STRING, description: 'The formal letter of recommendation text formatted in markdown.' }
      },
      required: ['title', 'letterContent']
    } as Schema,
    exemplarInputs: {
      institution: 'University of Denver',
      studentPronouns: 'he/him',
      relationship: 'Teacher and Mentor',
      importantInfo: 'Student Name is top 5 in his class. Strong performance in AP science and math. Two-sport athlete (baseball and basketball). Involved in National Green Schools Society and is student body president. Great time management and leadership skills.'
    }
  }
];

export const getToolConfig = (id: string): ToolConfig | undefined => {
  return toolsConfig.find((t) => t.id === id);
};
