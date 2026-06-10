import { Type, Schema } from '@google/genai';
import { ToolConfig } from '@/types/engine';

export const toolsConfig: ToolConfig[] = [
  {
    id: 'lesson-forge',
    name: 'LessonForge',
    description: 'Generate comprehensive, standard-aligned lesson plans in seconds.',
    iconName: 'book-open',
    inputs: [
      { id: 'grade', label: 'Grade level:', type: 'select', required: true, options: [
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
      ]},
      { id: 'topic', label: 'Topic, Standard, or Objective:', type: 'textarea', placeholder: 'e.g., Topic: The Water Cycle. Goal: Students should be able to explain evaporation, condensation, and precipitation using real-world examples.', required: true },
      { id: 'additionalCriteria', label: 'Additional Criteria:', type: 'textarea', placeholder: 'e.g., Include a group work activity and a visual diagram component.' },
      { id: 'standards', label: 'Standards Set to Align to:', type: 'textarea', placeholder: 'e.g., CBSE Board, NGSS, or CCSS' }
    ],
    systemPrompt: `You are an elite, world-class educational curriculum designer. Your objective is to create a masterpiece lesson plan that vastly outperforms standard AI generators like MagicSchool. 
    You must incorporate the latest pedagogical frameworks (such as Universal Design for Learning, Bloom's Taxonomy, and Gradual Release of Responsibility). 
    Ensure the lesson is rigorously aligned with the requested standards, highly differentiated for diverse learners, and deeply engaging. 
    Crucially: You must proactively build ALL associated worksheets, handouts, extension activities, and resources in extreme detail upfront. Provide specific instructions, example questions, and full answer keys.
    Do not use generic fluff. Every activity must be highly specific to the topic, actionable, and include time estimates. Output strictly in the required JSON schema.`,
    outputSchema: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Creative and descriptive title of the lesson' },
        lessonOverview: { type: Type.STRING, description: 'A 2-3 sentence engaging summary of the lesson' },
        essentialQuestions: { type: Type.ARRAY, items: { type: Type.STRING }, description: '2-3 broad, open-ended questions that drive the lesson' },
        standardsAddressed: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'List of specific educational standards addressed in this lesson' },
        learningObjectives: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Clear, measurable, and rigorous learning outcomes (e.g., SWBAT...)' },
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
            directInstruction: { type: Type.STRING, description: 'I Do: Explicit teaching and modeling phase' },
            guidedPractice: { type: Type.STRING, description: 'We Do: Collaborative practice phase with teacher support' },
            independentPractice: { type: Type.STRING, description: 'You Do: Independent application and mastery phase' },
            closureAndExitTicket: { type: Type.STRING, description: 'Final check for understanding and lesson wrap-up' }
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
        }
      },
      required: ['title', 'lessonOverview', 'essentialQuestions', 'learningObjectives', 'instructionalSequence', 'differentiationStrategies', 'assessmentMethods', 'studentHandoutsAndWorksheets']
    } as Schema
  },
  {
    id: 'assessment-studio',
    name: 'Assessment Studio',
    description: 'Create worksheets, quizzes, and practice papers from text or files.',
    iconName: 'file-text',
    inputs: [
      { id: 'type', label: 'Assessment Type', type: 'select', required: true, options: [
        { label: 'Worksheet', value: 'Worksheet' },
        { label: 'Quiz', value: 'Quiz' },
        { label: 'Practice Paper', value: 'Practice Paper' }
      ]},
      { id: 'grade', label: 'Grade Level', type: 'text', placeholder: 'e.g. 10th Grade', required: true },
      { id: 'subject', label: 'Subject', type: 'text', placeholder: 'e.g. History', required: true },
      { id: 'topic', label: 'Topic or Standard', type: 'text', placeholder: 'e.g. The Industrial Revolution', required: true },
      { id: 'difficulty', label: 'Difficulty Level', type: 'select', options: [
        { label: 'Easy', value: 'easy' },
        { label: 'Medium', value: 'medium' },
        { label: 'Hard', value: 'hard' }
      ]},
      { id: 'numQuestions', label: 'Number of Questions', type: 'number', placeholder: '12', required: true },
      { id: 'questionTypes', label: 'Question Types', type: 'text', placeholder: 'e.g. 10 Multiple choice questions and 2 short essay questions.' },
      { id: 'fileContext', label: 'Upload Material (PDF, Image, Excel)', type: 'file', description: 'Upload a file to base the assessment on.' },
      { id: 'linkContext', label: 'Source Material Link', type: 'text', description: 'Paste a Google Drive, OneDrive, or website link.' }
    ],
    systemPrompt: `You are an expert assessment creator. Generate an assessment (worksheet/quiz/practice paper) matching the requested difficulty and topic. If source material is provided, ensure questions directly assess the content of that material. Provide an accurate answer key.`,
    outputSchema: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        instructions: { type: Type.STRING },
        questions: { 
          type: Type.ARRAY, 
          items: { 
            type: Type.OBJECT, 
            properties: {
              number: { type: Type.INTEGER },
              type: { type: Type.STRING },
              questionText: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'For multiple choice only' }
            }
          } 
        },
        answerKey: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              number: { type: Type.INTEGER },
              question: { type: Type.STRING },
              answer: { type: Type.STRING },
              howToSolve: { type: Type.STRING, description: 'Explanation or steps to solve' }
            }
          }
        }
      },
      required: ['title', 'instructions', 'questions', 'answerKey']
    } as Schema
  },
  {
    id: 'rubric-builder',
    name: 'Rubric Builder',
    description: 'Design clear, structured grading rubrics for any assignment.',
    iconName: 'table',
    inputs: [
      { id: 'grade', label: 'Grade level:', type: 'select', required: true, options: [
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
      ]},
      { id: 'pointScale', label: 'Point Scale:', type: 'select', required: true, options: [
        { label: '3 Point Scale', value: '3' },
        { label: '4 Point Scale', value: '4' },
        { label: '5 Point Scale', value: '5' }
      ]},
      { id: 'standardObjective', label: 'Standard / Objective:', type: 'textarea', placeholder: 'e.g. Creative Writing Short Story', required: true },
      { id: 'assignmentDescription', label: 'Assignment Description:', type: 'textarea', placeholder: 'e.g. Write a fictional short story incorporating dialogue and setting description.', required: true },
      { id: 'additionalCustomization', label: 'Additional Customization for Rubric (Optional):', type: 'textarea', placeholder: 'e.g. Criteria: Plot structure, character development, grammar, and vocabulary usage.' },
      { id: 'standardsToAlign', label: 'Standards Set to Align to:', type: 'textarea', placeholder: 'Any standards worldwide (CCSS, TEKS, Ontario, Florida)' }
    ],
    systemPrompt: `You are an elite, world-class educational assessment specialist. Your objective is to create a masterpiece grading rubric that is extremely precise, strictly aligned with the provided standards and objectives, and eliminates grading ambiguity. 
    Use the requested Point Scale (e.g., 3, 4, or 5 points) to create clear, distinct performance level headers (e.g., Mastery, Proficient, Developing, Beginning).
    Break down the assignment description into critical skill categories. For each category, write highly specific descriptors for every single point level. 
    Do not use vague terms like "good" or "bad"; use observable, measurable metrics. Output strictly in the required JSON schema.`,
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
              descriptors: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'The specific, measurable descriptors for this category. The array length MUST exactly match the length of pointScaleHeaders, ordered highest score to lowest.'
              }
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
      required: ['title', 'overallObjective', 'pointScaleHeaders', 'rubricCriteria', 'feedbackBank']
    } as Schema
  }
];

export const getToolConfig = (id: string): ToolConfig | undefined => {
  return toolsConfig.find((t) => t.id === id);
};
