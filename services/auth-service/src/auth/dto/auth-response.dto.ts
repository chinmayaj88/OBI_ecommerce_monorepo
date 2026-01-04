import { ApiProperty } from '@nestjs/swagger';

export class AuthResponseDto {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  accessToken: string;

  @ApiProperty({ example: '770e8400-e29b-41d4-a716-446655440000' })
  userId: string;

  @ApiProperty({ example: 'john.doe@example.com' })
  email: string;
}

