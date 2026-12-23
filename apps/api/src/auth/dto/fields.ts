import { applyDecorators } from '@nestjs/common'
import { ApiProperty } from '@nestjs/swagger'
import { IsEmail, IsString, Matches, MinLength } from 'class-validator'
import { CODE_LENGTH } from '../auth.constants'

export const EmailField = () =>
  applyDecorators(IsEmail(), ApiProperty({ type: String }))

export const PasswordField = () =>
  applyDecorators(IsString(), MinLength(8), ApiProperty({ type: String }))

export const NameField = () =>
  applyDecorators(IsString(), MinLength(1), ApiProperty({ type: String }))

export const TokenField = () =>
  applyDecorators(IsString(), ApiProperty({ type: String }))

export const CodeField = () =>
  applyDecorators(
    Matches(new RegExp(`^\\d{${CODE_LENGTH}}$`)),
    ApiProperty({ type: String }),
  )
