import { useNavigate } from 'react-router-dom';
import { Card, Button, Form, Field } from '@/shared';
import { FaLaptopCode, FaWrench } from 'react-icons/fa';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import axios from 'axios';
import useAuth from '@/hooks/useAuth';
import useToast from '@/hooks/useToast';

const createWorkflowSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters'),
  description: z.string().optional(),
  type: z.string().default('all'),
});

type CreateWorkflowData = z.infer<typeof createWorkflowSchema>;

const CreateNew = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const toast = useToast();
  const API_URL =
    import.meta.env.VITE_BACKEND_URL || 'http://localhost:8080/api';

  const createMutation = useMutation({
    mutationFn: async (data: CreateWorkflowData) => {
      const token = session?.access_token;

      const response = await axios.post(`${API_URL}/workflows`, data, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      return response.data;
    },
    onSuccess: () => {
      toast.success('Workflow created securely and cached successfully!');
      queryClient.invalidateQueries({ queryKey: ['workflows'] });
      navigate('/dashboard');
    },
    onError: (error) => {
      console.error(error);
      toast.error('Failed to create workflow. Please check console logs.');
    },
  });

  const handleSubmit = (data: CreateWorkflowData) => {
    createMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6 flex flex-col items-center">
      <div className="w-full">
        <Card
          className="p-8 shadow-lg !border-t-4 !border-t-blue-500 max-w-2xl w-full mx-auto"
          rounded="large">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/40 rounded-lg text-blue-600 dark:text-blue-400">
              <FaWrench className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Create New Workflow
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Configure the details and starting point of your new agent
                automation.
              </p>
            </div>
          </div>

          <Form<CreateWorkflowData>
            schema={createWorkflowSchema}
            onSubmit={handleSubmit}
            className="space-y-6"
            defaultValues={{
              name: '',
              description: '',
              // @ts-ignore
              type: '',
            }}>
            {() => (
              <>
                <Field
                  name="name"
                  label="Workflow Name"
                  placeholder="e.g. Scrape E-commerce Items"
                />

                <Field
                  name="description"
                  label="Description"
                  type="textarea"
                  placeholder="Briefly describe what this workflow is supposed to automate..."
                  rows={3}
                />

                <div className="pt-4 flex items-center justify-end gap-3 border-t border-gray-100 dark:border-gray-800">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => navigate(-1)}
                    disabled={createMutation.isPending}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    loading={createMutation.isPending}
                    className="flex items-center gap-2">
                    <FaLaptopCode />
                    Create Workflow
                  </Button>
                </div>
              </>
            )}
          </Form>
        </Card>
      </div>
    </div>
  );
};

export default CreateNew;
