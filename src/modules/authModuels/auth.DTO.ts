import z from "zod";
import { confirmEmailSchema, loginSchema, resendOtpSchema, signupSchema, confirmTwoStepVerificationSchema, loginConfirmationSchema } from "./auth.validation";




export type SignDto = z.infer<typeof signupSchema>

export type confirmEmailDto = z.infer<typeof confirmEmailSchema>

export type resendOtpDto = z.infer<typeof resendOtpSchema>

export type loginDto = z.infer<typeof loginSchema>

export type confirmTwoStepVerificationDto = z.infer<typeof confirmTwoStepVerificationSchema>

export type loginConfirmationDto = z.infer<typeof loginConfirmationSchema>