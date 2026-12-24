import { Module } from '@nestjs/common'
import { AuthModule } from '#/auth'
import { HabitController } from './habit.controller'
import { HabitDemo } from './habit.demo'
import { HabitService } from './habit.service'

@Module({
  imports: [AuthModule],
  controllers: [HabitController],
  providers: [HabitService, HabitDemo],
})
export class HabitModule {}
