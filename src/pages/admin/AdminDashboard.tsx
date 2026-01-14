export default function AdminDashboard() {
  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Admin Dashboard</h1>
      
      <div className="bg-white rounded-lg shadow">
        <div className="p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Welcome to Flight Management</h2>
          <p className="text-gray-600 mb-6">
            Manage your airline's flight inventory. You can add, update, search, and remove flights from the system.
          </p>
          <a
            href="/admin/flights"
            className="inline-flex items-center px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition"
          >
            Go to Flight Management
          </a>
        </div>
      </div>
    </div>
  )
}
