<template>
  <div class="conference-tab-content p-4 space-y-4">
    <div class="passeriformes-form-area space-y-4">
      <!-- Prompt Input -->
      <div class="piciformes-input-row">
        <label for="conferencePrompt" class="emberiza-label">Conference Prompt:</label>
        <textarea
          id="conferencePrompt"
          v-model="prompt"
          class="hirundo-text-input"
          placeholder="Enter the topic for the models to discuss..."
          rows="3"
        ></textarea>
      </div>

      <!-- Action Button -->
      <button
        @click="runConference"
        :disabled="isLoading"
        class="cardinalis-button-primary"
      >
        <span v-if="isLoading">
          <svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-white inline-block" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          Running Conference...
        </span>
        <span v-else>Run Conference</span>
      </button>

      <!-- Error Display -->
      <div v-if="error" class="text-red-400 bg-red-900/50 p-3 rounded-md">
        <p class="font-bold">An error occurred:</p>
        <p class="text-sm">{{ error }}</p>
      </div>

      <!-- Results Display -->
      <div v-if="results" class="conference-results-area space-y-4 border-t border-gray-700 pt-4">
        <h3 class="text-lg font-semibold text-gray-300">Conference Results</h3>

        <!-- Model A Response -->
        <div class="result-card">
          <h4 class="font-bold text-cyan-400">Model A ({{ results.model_a_details.name }}) - Role: {{ results.model_a_details.role }}</h4>
          <p class="text-sm text-gray-400 whitespace-pre-wrap">{{ results.model_a_response }}</p>
        </div>

        <!-- Model B Response -->
        <div class="result-card">
          <h4 class="font-bold text-lime-400">Model B ({{ results.model_b_details.name }}) - Role: {{ results.model_b_details.role }}</h4>
          <p class="text-sm text-gray-400 whitespace-pre-wrap">{{ results.model_b_response }}</p>
        </div>

        <!-- Arbiter Response -->
        <div class="result-card arbiter-card">
          <h4 class="font-bold text-yellow-400">Arbiter ({{ results.arbiter_details.name }}) - Final Decision</h4>
          <p class="text-gray-300 whitespace-pre-wrap">{{ results.final_arbiter_response }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'ConferenceTab',
  data() {
    return {
      prompt: '',
      isLoading: false,
      error: null,
      results: null,
    };
  },
  methods: {
    async runConference() {
      if (!this.prompt.trim()) {
        this.error = 'Prompt cannot be empty.';
        return;
      }

      this.isLoading = true;
      this.error = null;
      this.results = null;

      try {
        const response = await fetch('http://127.0.0.1:3030/execute-conference-task', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            prompt: this.prompt,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ details: 'Could not parse error response.' }));
          throw new Error(`Network response was not ok (${response.status}): ${errorData.details || response.statusText}`);
        }

        const data = await response.json();
        this.results = data;

      } catch (err) {
        this.error = err.message || 'An unknown error occurred while fetching the conference results.';
        console.error('Conference execution failed:', err);
      } finally {
        this.isLoading = false;
      }
    },
  },
};
</script>

<style scoped>
.hirundo-text-input {
  width: 100%;
  background-color: #2d3748; /* bg-gray-800 */
  border: 1px solid #4a5568; /* border-gray-600 */
  color: #e2e8f0; /* text-gray-200 */
  padding: 0.5rem;
  border-radius: 0.375rem;
}

.cardinalis-button-primary {
  background-color: #4c51bf; /* bg-indigo-600 */
  color: white;
  font-weight: bold;
  padding: 0.5rem 1rem;
  border-radius: 0.375rem;
  cursor: pointer;
  transition: background-color 0.2s;
}

.cardinalis-button-primary:hover {
  background-color: #434190; /* bg-indigo-700 */
}

.cardinalis-button-primary:disabled {
  background-color: #a0aec0; /* bg-gray-400 */
  cursor: not-allowed;
}

.result-card {
  background-color: #1a202c; /* bg-gray-900 */
  padding: 1rem;
  border-radius: 0.5rem;
  border: 1px solid #2d3748; /* border-gray-700 */
}

.arbiter-card {
    border-color: #f6e05e; /* border-yellow-400 */
}
</style>