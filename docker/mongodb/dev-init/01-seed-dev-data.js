// Development Database Seeding Script for FitGuard Pro
// This script seeds the development database with sample data

// Switch to the application database
db = db.getSiblingDB('fitguard_pro');

// Clear existing data (for development)
db.users.drop();
db.exercises.drop();
db.sessions.drop();
db.analysis_reports.drop();
db.training_records.drop();

print('Cleared existing development data');

// Seed sample users
db.users.insertMany([
  {
    _id: ObjectId(),
    email: 'admin@fitguard.com',
    username: 'admin',
    password: '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8Qz8K2', // password: admin123
    firstName: 'Admin',
    lastName: 'User',
    role: 'admin',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: ObjectId(),
    email: 'user1@fitguard.com',
    username: 'user1',
    password: '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8Qz8K2', // password: user123
    firstName: 'John',
    lastName: 'Doe',
    role: 'user',
    isActive: true,
    preferences: {
      language: 'zh-CN',
      units: 'metric',
      notifications: true
    },
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: ObjectId(),
    email: 'user2@fitguard.com',
    username: 'user2',
    password: '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8Qz8K2', // password: user123
    firstName: 'Jane',
    lastName: 'Smith',
    role: 'user',
    isActive: true,
    preferences: {
      language: 'en-US',
      units: 'imperial',
      notifications: false
    },
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);

print('Seeded sample users');

// Seed sample exercises
db.exercises.insertMany([
  {
    _id: ObjectId(),
    name: '深蹲',
    category: 'lower',
    difficulty: 'beginner',
    description: '基础下肢训练动作，主要锻炼大腿和臀部肌肉',
    instructions: [
      '双脚与肩同宽站立',
      '脚尖略微向外',
      '下蹲至大腿与地面平行',
      '保持背部挺直',
      '膝盖不要超过脚尖',
      '缓慢站起'
    ],
    targetMuscles: ['quadriceps', 'glutes', 'hamstrings'],
    equipment: 'none',
    duration: 30,
    calories: 50,
    imageUrl: '/images/exercises/squat.jpg',
    videoUrl: '/videos/exercises/squat.mp4',
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: ObjectId(),
    name: '俯卧撑',
    category: 'upper',
    difficulty: 'beginner',
    description: '基础上肢训练动作，主要锻炼胸肌、肩部和手臂',
    instructions: [
      '俯卧撑姿势，双手与肩同宽',
      '保持身体挺直',
      '下降至胸部接近地面',
      '推起至起始位置',
      '保持核心稳定'
    ],
    targetMuscles: ['chest', 'shoulders', 'triceps'],
    equipment: 'none',
    duration: 45,
    calories: 60,
    imageUrl: '/images/exercises/pushup.jpg',
    videoUrl: '/videos/exercises/pushup.mp4',
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: ObjectId(),
    name: '平板支撑',
    category: 'core',
    difficulty: 'beginner',
    description: '核心稳定性训练，主要锻炼腹部和背部肌肉',
    instructions: [
      '前臂支撑，肘部在肩膀下方',
      '保持身体挺直',
      '收紧核心肌肉',
      '保持呼吸',
      '避免臀部过高或过低'
    ],
    targetMuscles: ['core', 'back', 'shoulders'],
    equipment: 'none',
    duration: 60,
    calories: 40,
    imageUrl: '/images/exercises/plank.jpg',
    videoUrl: '/videos/exercises/plank.mp4',
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: ObjectId(),
    name: '引体向上',
    category: 'upper',
    difficulty: 'advanced',
    description: '高级上肢训练动作，主要锻炼背部和手臂肌肉',
    instructions: [
      '双手正握单杠',
      '身体悬垂',
      '上拉至下巴过杠',
      '缓慢下降',
      '保持身体稳定'
    ],
    targetMuscles: ['lats', 'biceps', 'rhomboids'],
    equipment: 'pullup_bar',
    duration: 90,
    calories: 80,
    imageUrl: '/images/exercises/pullup.jpg',
    videoUrl: '/videos/exercises/pullup.mp4',
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: ObjectId(),
    name: '硬拉',
    category: 'lower',
    difficulty: 'intermediate',
    description: '复合下肢训练动作，主要锻炼后链肌肉群',
    instructions: [
      '双脚与肩同宽站立',
      '保持背部挺直',
      '从地面拉起重量',
      '保持核心稳定',
      '缓慢放下重量'
    ],
    targetMuscles: ['hamstrings', 'glutes', 'lower_back'],
    equipment: 'barbell',
    duration: 120,
    calories: 100,
    imageUrl: '/images/exercises/deadlift.jpg',
    videoUrl: '/videos/exercises/deadlift.mp4',
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);

print('Seeded sample exercises');

// Seed sample training sessions
const userId1 = db.users.findOne({username: 'user1'})._id;
const userId2 = db.users.findOne({username: 'user2'})._id;
const exerciseId1 = db.exercises.findOne({name: '深蹲'})._id;
const exerciseId2 = db.exercises.findOne({name: '俯卧撑'})._id;
const exerciseId3 = db.exercises.findOne({name: '平板支撑'})._id;

db.sessions.insertMany([
  {
    _id: ObjectId(),
    userId: userId1,
    exerciseId: exerciseId1,
    startTime: new Date(Date.now() - 3600000), // 1 hour ago
    endTime: new Date(Date.now() - 3300000), // 30 minutes ago
    status: 'completed',
    duration: 30,
    calories: 50,
    notes: '第一次尝试深蹲，动作还需要改进',
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: ObjectId(),
    userId: userId1,
    exerciseId: exerciseId2,
    startTime: new Date(Date.now() - 1800000), // 30 minutes ago
    endTime: new Date(Date.now() - 1500000), // 15 minutes ago
    status: 'completed',
    duration: 15,
    calories: 30,
    notes: '俯卧撑做得不错，可以增加次数',
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: ObjectId(),
    userId: userId2,
    exerciseId: exerciseId3,
    startTime: new Date(Date.now() - 900000), // 15 minutes ago
    endTime: null,
    status: 'active',
    duration: 0,
    calories: 0,
    notes: '正在进行平板支撑训练',
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);

print('Seeded sample training sessions');

// Seed sample analysis reports
const sessionId1 = db.sessions.findOne({userId: userId1, exerciseId: exerciseId1})._id;
const sessionId2 = db.sessions.findOne({userId: userId1, exerciseId: exerciseId2})._id;

db.analysis_reports.insertMany([
  {
    _id: ObjectId(),
    sessionId: sessionId1,
    userId: userId1,
    exerciseId: exerciseId1,
    overallScore: 75,
    riskLevel: 'medium',
    suggestions: [
      '保持膝盖与脚尖方向一致',
      '下蹲时保持背部挺直',
      '可以增加动作幅度'
    ],
    detailedAnalysis: {
      postureScore: 80,
      formScore: 70,
      stabilityScore: 75,
      keyPoints: [
        {name: '膝盖角度', score: 85, suggestion: '保持良好'},
        {name: '背部姿态', score: 70, suggestion: '需要改进'},
        {name: '核心稳定', score: 75, suggestion: '继续练习'}
      ],
      riskFactors: [
        {factor: '膝盖内扣', level: 'medium', description: '膝盖略微向内，需要注意'},
        {factor: '背部弯曲', level: 'low', description: '轻微弯曲，可以接受'}
      ]
    },
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: ObjectId(),
    sessionId: sessionId2,
    userId: userId1,
    exerciseId: exerciseId2,
    overallScore: 85,
    riskLevel: 'low',
    suggestions: [
      '动作标准，继续保持',
      '可以尝试增加次数',
      '注意呼吸节奏'
    ],
    detailedAnalysis: {
      postureScore: 90,
      formScore: 85,
      stabilityScore: 80,
      keyPoints: [
        {name: '手臂位置', score: 90, suggestion: '位置正确'},
        {name: '身体姿态', score: 85, suggestion: '保持良好'},
        {name: '下降深度', score: 80, suggestion: '可以更深一些'}
      ],
      riskFactors: [
        {factor: '肩膀位置', level: 'low', description: '肩膀位置正确'},
        {factor: '核心稳定', level: 'low', description: '核心稳定良好'}
      ]
    },
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);

print('Seeded sample analysis reports');

// Seed sample training records
db.training_records.insertMany([
  {
    _id: ObjectId(),
    userId: userId1,
    exerciseId: exerciseId1,
    date: new Date(Date.now() - 86400000), // Yesterday
    duration: 30,
    calories: 50,
    sets: 3,
    reps: 10,
    weight: 0,
    notes: '深蹲训练记录',
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: ObjectId(),
    userId: userId1,
    exerciseId: exerciseId2,
    date: new Date(Date.now() - 172800000), // 2 days ago
    duration: 20,
    calories: 40,
    sets: 2,
    reps: 15,
    weight: 0,
    notes: '俯卧撑训练记录',
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: ObjectId(),
    userId: userId2,
    exerciseId: exerciseId3,
    date: new Date(Date.now() - 259200000), // 3 days ago
    duration: 60,
    calories: 40,
    sets: 1,
    reps: 1,
    weight: 0,
    notes: '平板支撑训练记录',
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);

print('Seeded sample training records');

// Create indexes for better performance
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ username: 1 }, { unique: true });
db.users.createIndex({ createdAt: 1 });

db.exercises.createIndex({ category: 1 });
db.exercises.createIndex({ difficulty: 1 });
db.exercises.createIndex({ name: 1 });

db.sessions.createIndex({ userId: 1 });
db.sessions.createIndex({ exerciseId: 1 });
db.sessions.createIndex({ startTime: 1 });
db.sessions.createIndex({ status: 1 });

db.analysis_reports.createIndex({ sessionId: 1 });
db.analysis_reports.createIndex({ userId: 1 });
db.analysis_reports.createIndex({ createdAt: 1 });
db.analysis_reports.createIndex({ overallScore: 1 });

db.training_records.createIndex({ userId: 1 });
db.training_records.createIndex({ exerciseId: 1 });
db.training_records.createIndex({ date: 1 });
db.training_records.createIndex({ userId: 1, date: 1 });

print('Created database indexes');

print('Development database seeding completed successfully!');
