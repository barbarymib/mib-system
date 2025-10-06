import { useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Alert,
  InputAdornment,
  IconButton,
  Divider,
  FormControlLabel,
  Checkbox,
  Stepper,
  Step,
  StepLabel,
} from '@mui/material';
import {
  Visibility,
  VisibilityOff,
  Email,
  Lock,
  Person,
  Business,
  Phone,
} from '@mui/icons-material';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import toast from 'react-hot-toast';

import { useAuth } from '@/hooks/useAuth';
import { useTranslation } from '@/hooks/useTranslation';
import { AuthLayout } from '@/components/layouts/AuthLayout';
import { LoadingButton } from '@/components/ui/LoadingButton';

const schema = yup.object({
  // Company Information
  companyName: yup.string().required('Company name is required'),
  companyEmail: yup.string().email('Invalid email format').required('Company email is required'),
  companyPhone: yup.string().required('Company phone is required'),
  companyAddress: yup.string().required('Company address is required'),
  
  // Admin User Information
  firstName: yup.string().required('First name is required'),
  lastName: yup.string().required('Last name is required'),
  email: yup.string().email('Invalid email format').required('Email is required'),
  phone: yup.string().required('Phone number is required'),
  password: yup
    .string()
    .min(8, 'Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain uppercase, lowercase, and number')
    .required('Password is required'),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref('password')], 'Passwords must match')
    .required('Confirm password is required'),
  
  // Terms and conditions
  acceptTerms: yup.boolean().oneOf([true], 'You must accept the terms and conditions'),
});

type RegisterFormData = yup.InferType<typeof schema>;

const steps = ['Company Information', 'Admin User', 'Confirmation'];

export default function Register() {
  const router = useRouter();
  const { register: registerUser, isLoading } = useAuth();
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [activeStep, setActiveStep] = useState(0);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<RegisterFormData>({
    resolver: yupResolver(schema),
    defaultValues: {
      acceptTerms: false,
    },
  });

  const watchedFields = watch();

  const onSubmit = async (data: RegisterFormData) => {
    try {
      setError('');
      await registerUser(data);
      toast.success(t('auth.registrationSuccess'));
      router.push('/auth/login');
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('auth.registrationError');
      setError(errorMessage);
      toast.error(errorMessage);
    }
  };

  const handleNext = () => {
    setActiveStep((prevActiveStep) => prevActiveStep + 1);
  };

  const handleBack = () => {
    setActiveStep((prevActiveStep) => prevActiveStep - 1);
  };

  const renderStepContent = (step: number) => {
    switch (step) {
      case 0:
        return (
          <>
            <TextField
              {...register('companyName')}
              fullWidth
              label={t('auth.companyName')}
              placeholder={t('auth.companyNamePlaceholder')}
              error={!!errors.companyName}
              helperText={errors.companyName?.message}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Business />
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 2 }}
            />

            <TextField
              {...register('companyEmail')}
              fullWidth
              type="email"
              label={t('auth.companyEmail')}
              placeholder={t('auth.companyEmailPlaceholder')}
              error={!!errors.companyEmail}
              helperText={errors.companyEmail?.message}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Email />
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 2 }}
            />

            <TextField
              {...register('companyPhone')}
              fullWidth
              label={t('auth.companyPhone')}
              placeholder={t('auth.companyPhonePlaceholder')}
              error={!!errors.companyPhone}
              helperText={errors.companyPhone?.message}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Phone />
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 2 }}
            />

            <TextField
              {...register('companyAddress')}
              fullWidth
              multiline
              rows={3}
              label={t('auth.companyAddress')}
              placeholder={t('auth.companyAddressPlaceholder')}
              error={!!errors.companyAddress}
              helperText={errors.companyAddress?.message}
              sx={{ mb: 2 }}
            />
          </>
        );

      case 1:
        return (
          <>
            <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
              <TextField
                {...register('firstName')}
                fullWidth
                label={t('auth.firstName')}
                placeholder={t('auth.firstNamePlaceholder')}
                error={!!errors.firstName}
                helperText={errors.firstName?.message}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Person />
                    </InputAdornment>
                  ),
                }}
              />

              <TextField
                {...register('lastName')}
                fullWidth
                label={t('auth.lastName')}
                placeholder={t('auth.lastNamePlaceholder')}
                error={!!errors.lastName}
                helperText={errors.lastName?.message}
              />
            </Box>

            <TextField
              {...register('email')}
              fullWidth
              type="email"
              label={t('auth.email')}
              placeholder={t('auth.emailPlaceholder')}
              error={!!errors.email}
              helperText={errors.email?.message}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Email />
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 2 }}
            />

            <TextField
              {...register('phone')}
              fullWidth
              label={t('auth.phone')}
              placeholder={t('auth.phonePlaceholder')}
              error={!!errors.phone}
              helperText={errors.phone?.message}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Phone />
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 2 }}
            />

            <TextField
              {...register('password')}
              fullWidth
              type={showPassword ? 'text' : 'password'}
              label={t('auth.password')}
              placeholder={t('auth.passwordPlaceholder')}
              error={!!errors.password}
              helperText={errors.password?.message}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Lock />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword(!showPassword)}
                      edge="end"
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 2 }}
            />

            <TextField
              {...register('confirmPassword')}
              fullWidth
              type={showConfirmPassword ? 'text' : 'password'}
              label={t('auth.confirmPassword')}
              placeholder={t('auth.confirmPasswordPlaceholder')}
              error={!!errors.confirmPassword}
              helperText={errors.confirmPassword?.message}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Lock />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      edge="end"
                    >
                      {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 2 }}
            />
          </>
        );

      case 2:
        return (
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="h6" gutterBottom>
              {t('auth.confirmRegistration')}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              {t('auth.confirmRegistrationSubtitle')}
            </Typography>

            <Box sx={{ textAlign: 'left', mb: 3 }}>
              <Typography variant="subtitle2" gutterBottom>
                {t('auth.companyInformation')}:
              </Typography>
              <Typography variant="body2">
                {watchedFields.companyName} - {watchedFields.companyEmail}
              </Typography>
              
              <Typography variant="subtitle2" gutterBottom sx={{ mt: 2 }}>
                {t('auth.adminUser')}:
              </Typography>
              <Typography variant="body2">
                {watchedFields.firstName} {watchedFields.lastName} - {watchedFields.email}
              </Typography>
            </Box>

            <FormControlLabel
              control={
                <Checkbox
                  {...register('acceptTerms')}
                  color="primary"
                />
              }
              label={
                <Typography variant="body2">
                  {t('auth.acceptTerms')}{' '}
                  <Link href="/terms" passHref>
                    <Typography
                      component="a"
                      color="primary"
                      sx={{ textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
                    >
                      {t('auth.termsAndConditions')}
                    </Typography>
                  </Link>
                </Typography>
              }
              sx={{ mb: 2 }}
            />
            {errors.acceptTerms && (
              <Typography variant="body2" color="error" sx={{ mb: 2 }}>
                {errors.acceptTerms.message}
              </Typography>
            )}
          </Box>
        );

      default:
        return null;
    }
  };

  return (
    <AuthLayout title={t('auth.signUp')}>
      <Card sx={{ maxWidth: 500, width: '100%' }}>
        <CardContent sx={{ p: 4 }}>
          <Box sx={{ textAlign: 'center', mb: 3 }}>
            <Typography variant="h4" component="h1" gutterBottom>
              {t('auth.signUp')}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {t('auth.signUpSubtitle')}
            </Typography>
          </Box>

          <Stepper activeStep={activeStep} sx={{ mb: 3 }}>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit(onSubmit)}>
            {renderStepContent(activeStep)}

            <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3 }}>
              <Button
                disabled={activeStep === 0}
                onClick={handleBack}
                variant="outlined"
              >
                {t('common.back')}
              </Button>

              {activeStep === steps.length - 1 ? (
                <LoadingButton
                  type="submit"
                  variant="contained"
                  loading={isLoading}
                >
                  {t('auth.createAccount')}
                </LoadingButton>
              ) : (
                <Button
                  variant="contained"
                  onClick={handleNext}
                >
                  {t('common.next')}
                </Button>
              )}
            </Box>

            <Divider sx={{ my: 3 }}>
              <Typography variant="body2" color="text.secondary">
                {t('auth.or')}
              </Typography>
            </Divider>

            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                {t('auth.haveAccount')}{' '}
                <Link href="/auth/login" passHref>
                  <Typography
                    component="a"
                    color="primary"
                    sx={{ textDecoration: 'none', fontWeight: 'medium', '&:hover': { textDecoration: 'underline' } }}
                  >
                    {t('auth.signIn')}
                  </Typography>
                </Link>
              </Typography>
            </Box>
          </Box>
        </CardContent>
      </Card>
    </AuthLayout>
  );
}