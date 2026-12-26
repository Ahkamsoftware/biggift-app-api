import React, { useState } from 'react'
import { Eye, EyeOff, Users } from 'lucide-react'
import { FaArrowLeft } from 'react-icons/fa'
import { useNavigate } from 'react-router-dom'
import { useMenu } from '@/contexts/MenuContext'
import { useDispatch, useSelector } from 'react-redux'
import { AppDispatch, RootState } from '@/lib/store'
import { useToast } from '@/hooks/use-toast'
import { postLoginPath } from '@/lib/session'
import { loginEmployee, clearError } from '@/lib/features/authenticationSlice'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import Footer from '@/components/screens/Home/Footer'
import FlipText from "@/motion/FlipText";
import { Reveal } from "@/components/ui/Reveal";

export function EmployeeLoginPage() {
    const { selectedCategory, selectedSubCategory, goHome } = useMenu()
    const navigate = useNavigate()
  
  const dispatch = useDispatch<AppDispatch>();
  const { loading, error } = useSelector((state: RootState) => state.authentication);
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false
  })

  const [errors, setErrors] = useState({
    email: '',
    password: ''
  })

  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const validateForm = () => {
    const newErrors = { email: '', password: '' }
    let isValid = true

    if (!formData.email) {
      newErrors.email = 'Email is required'
      isValid = false
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email format is invalid'
      isValid = false
    }

    if (!formData.password) {
      newErrors.password = 'Password is required'
      isValid = false
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters'
      isValid = false
    }

    setErrors(newErrors)
    return isValid
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) return

    setIsLoading(true)

    try {
      const resultAction = await dispatch(
        loginEmployee({
          email_address: formData.email.trim(),
          password: formData.password
        })
      );

      if (loginEmployee.fulfilled.match(resultAction)) {
        toast({
          title: "Login Successful",
          description: "Welcome back to BIGGIFT!",
        });
        setFormData({ email: '', password: '', rememberMe: false });
        // Full reload so every slice re-reads the new session.
        window.location.href = postLoginPath('employee');
        return;
      }

      toast({
        title: "Login Failed",
        description: (resultAction.payload as string) || "Invalid email or password",
        variant: "destructive",
      });
    } catch (err: unknown) {
      toast({
        title: "Login Failed",
        description: err instanceof Error ? err.message : "Server error",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))

    if (errors[name as keyof typeof errors]) {
      setErrors(prev => ({ ...prev, [name]: '' }))
    }

    if (error) {
      dispatch(clearError())
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <button
            onClick={() => {
              goHome()
              navigate('/')
            }}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-800 font-medium"
          >
            <FaArrowLeft />
            Back to Home
          </button>
        </div>

        <section className="py-8">
          <div className="container mx-auto px-4">
            <div className="text-center mb-1">
              <h1 className="text-4xl md:text-5xl font-bold mb-4">
                <FlipText as="span" onMount className="text-foreground">Welcome</FlipText>{' '}
                <FlipText as="span" onMount className="text-primary" startDelay={0.3}>Back</FlipText>
              </h1>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Login To Your BIGGIFT Account
              </p>
            </div>
          </div>
        </section>

        <section className="py-8">
          <Reveal hero delay={250} className="container mx-auto px-4">
            <div className="flex justify-center">
              <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-border p-5 sm:p-8">
                <div className="space-y-6">
                  <div className="text-center">
                    <div className="flex justify-center mb-4">
                      <div className="w-12 h-12 rounded-full bg-brand-50 flex items-center justify-center">
                        <Users className="w-6 h-6 text-brand-600" />
                      </div>
                    </div>
                    <h2 className="text-xl font-semibold text-foreground">Client Employee Login</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Access Your Personal BIGGIFT Account
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="email">Email Address</Label>
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        placeholder="Enter your email"
                        value={formData.email}
                        onChange={handleInputChange}
                        className={errors.email ? 'border-destructive' : ''}
                      />
                      {errors.email && (
                        <p className="text-sm text-destructive">{errors.email}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="password">Password</Label>
                      <div className="relative">
                        <Input
                          id="password"
                          name="password"
                          type={showPassword ? 'text' : 'password'}
                          placeholder="Enter your password"
                          value={formData.password}
                          onChange={handleInputChange}
                          className={`pr-10 ${errors.password ? 'border-destructive' : ''}`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(prev => !prev)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                          {showPassword
                            ? <EyeOff className="w-4 h-4" />
                            : <Eye className="w-4 h-4" />
                          }
                        </button>
                      </div>
                      {errors.password && (
                        <p className="text-sm text-destructive">{errors.password}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="rememberMe"
                          checked={formData.rememberMe}
                          onCheckedChange={(checked) =>
                            setFormData(prev => ({ ...prev, rememberMe: checked as boolean }))
                          }
                        />
                        <Label htmlFor="rememberMe" className="text-sm whitespace-nowrap cursor-pointer select-none">
                          Remember me
                        </Label>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('/forgot-password/employee')}
                        className="text-sm text-brand-600 hover:text-brand-700 hover:underline whitespace-nowrap"
                      >
                        Forgot password?
                      </button>
                    </div>

                    {error && (
                      <div className="bg-destructive/10 border border-destructive/30 rounded-md p-3">
                        <p className="text-sm text-destructive">{error}</p>
                      </div>
                    )}

                    <Button
                      type="submit"
                      gift="ribbon"
                      className="w-full bg-brand-600 hover:bg-brand-700 text-white"
                      disabled={isLoading}
                    >
                      {isLoading ? 'Logging In...' : 'Log In →'}
                    </Button>
                  </form>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      </div>
      <Footer />
    </div>
  )
}