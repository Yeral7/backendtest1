import { IsString } from 'class-validator'

export class RejectEquipmentRequestDto {
  @IsString()
  decisionNote!: string
}
