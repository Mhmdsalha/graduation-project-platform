import React, { useState, useEffect } from 'react';

const EditSupervisorStatusModal = ({ show, onClose, currentStatus, currentMaxProjects, onSave }) => {
  const [status, setStatus] = useState(currentStatus);
  const [maxProjects, setMaxProjects] = useState(currentMaxProjects);

  useEffect(() => {
    setStatus(currentStatus);
    setMaxProjects(currentMaxProjects);
  }, [currentStatus, currentMaxProjects]);

  if (!show) {
    return null;
  }

  const handleSubmit = () => {
    onSave(status, maxProjects);
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-lg shadow-lg w-full max-w-md">
        <h2 className="text-2xl font-bold mb-4">Edit Supervisor Status</h2>
        <div className="mb-4">
          <label htmlFor="status" className="block text-gray-700 text-sm font-bold mb-2">Status:</label>
          <select
            id="status"
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="Available">Available</option>
            <option value="Full">Full</option>
          </select>
        </div>
        <div className="mb-6">
          <label htmlFor="maxProjects" className="block text-gray-700 text-sm font-bold mb-2">Max Projects:</label>
          <input
            type="number"
            id="maxProjects"
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
            value={maxProjects}
            onChange={(e) => setMaxProjects(parseInt(e.target.value))}
            min="1"
          />
        </div>
        <div className="flex justify-end">
          <button
            onClick={onClose}
            className="bg-gray-300 hover:bg-gray-400 text-black font-bold py-2 px-4 rounded mr-2"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditSupervisorStatusModal;


