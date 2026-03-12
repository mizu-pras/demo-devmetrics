import { DeployStatus, MetricType, PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

const TEAM_MEMBERS = ['alice', 'bob', 'carol', 'dave', 'eve', 'frank', 'grace', 'henry']

const REPO_NAMES = [
  'api-gateway',
  'web-frontend',
  'mobile-app',
  'auth-service',
  'data-pipeline',
  'notification-service',
  'payment-engine',
  'search-service',
  'analytics-core',
  'infra-config'
]

function randomBetween(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function randomFloat(min: number, max: number) {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100
}

async function seed() {
  await prisma.metric.deleteMany()
  await prisma.pullRequest.deleteMany()
  await prisma.deployment.deleteMany()
  await prisma.repository.deleteMany()
  await prisma.member.deleteMany()
  await prisma.workspace.deleteMany()
  await prisma.user.deleteMany()

  const hashedPassword = await bcrypt.hash('password123', 10)
  const demoUser = await prisma.user.create({
    data: { name: 'Demo User', email: 'demo@devmetrics.io', password: hashedPassword }
  })

  const teamUsers = await Promise.all(
    TEAM_MEMBERS.map((name) =>
      prisma.user.create({
        data: {
          name: name.charAt(0).toUpperCase() + name.slice(1),
          email: `${name}@devmetrics.io`,
          password: hashedPassword
        }
      })
    )
  )

  const workspace = await prisma.workspace.create({
    data: { name: 'Acme Engineering', slug: 'acme-engineering' }
  })

  await prisma.member.create({
    data: { userId: demoUser.id, workspaceId: workspace.id, role: 'OWNER' }
  })

  await Promise.all(
    teamUsers.map((user, index) =>
      prisma.member.create({
        data: {
          userId: user.id,
          workspaceId: workspace.id,
          role: index < 2 ? 'ADMIN' : 'VIEWER'
        }
      })
    )
  )

  const repositories = await Promise.all(
    REPO_NAMES.map((name) =>
      prisma.repository.create({
        data: { name, workspaceId: workspace.id }
      })
    )
  )

  const now = new Date()
  const sixMonthsAgo = new Date(now)
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)

  for (const repository of repositories) {
    const currentDate = new Date(sixMonthsAgo)

    while (currentDate <= now) {
      const metricTypes: { type: MetricType; min: number; max: number }[] = [
        { type: 'PR_COUNT', min: 0, max: 5 },
        { type: 'COMMIT_COUNT', min: 1, max: 20 },
        { type: 'REVIEW_TIME', min: 30, max: 480 },
        { type: 'BUG_COUNT', min: 0, max: 3 },
        { type: 'COVERAGE_PCT', min: 60, max: 95 },
        { type: 'DEPLOY_COUNT', min: 0, max: 3 }
      ]

      await prisma.metric.createMany({
        data: metricTypes.map(({ type, min, max }) => ({
          repoId: repository.id,
          date: new Date(currentDate),
          type,
          value: type === 'COVERAGE_PCT' ? randomFloat(min, max) : randomBetween(min, max)
        }))
      })

      const prCount = randomBetween(0, 3)
      for (let i = 0; i < prCount; i += 1) {
        const author = TEAM_MEMBERS[randomBetween(0, TEAM_MEMBERS.length - 1)]
        const createdAt = new Date(currentDate)
        createdAt.setHours(randomBetween(8, 18), randomBetween(0, 59))

        const isMerged = Math.random() > 0.15
        const reviewTime = isMerged ? randomBetween(30, 480) : null
        const mergedAt = isMerged ? new Date(createdAt.getTime() + (reviewTime ?? 60) * 60 * 1000) : null

        await prisma.pullRequest.create({
          data: {
            repoId: repository.id,
            author,
            title: `${['fix', 'feat', 'chore', 'refactor'][randomBetween(0, 3)]}: ${repository.name} update #${randomBetween(100, 999)}`,
            createdAt,
            mergedAt,
            reviewTime
          }
        })
      }

      if (Math.random() > 0.6) {
        const deployCount = randomBetween(1, 2)
        for (let i = 0; i < deployCount; i += 1) {
          await prisma.deployment.create({
            data: {
              repoId: repository.id,
              env: ['staging', 'production'][randomBetween(0, 1)],
              deployedAt: new Date(currentDate),
              status: Math.random() > 0.1 ? DeployStatus.SUCCESS : DeployStatus.FAILURE
            }
          })
        }
      }

      currentDate.setDate(currentDate.getDate() + 1)
    }
  }
}

seed()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
