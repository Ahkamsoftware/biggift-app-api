// import React from 'react'
// import { useMenu } from '../../contexts/MenuContext'
// import { FaArrowLeft, FaBox } from 'react-icons/fa'

// const ProductScreen: React.FC = () => {
//   const { selectedCategory, selectedSubCategory, goHome } = useMenu()

//   return (
//     <div className="min-h-screen bg-gray-50 py-8">
//       <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
//         {/* Header */}
//         <div className="flex items-center justify-between mb-8">
//           <button
//             onClick={goHome}
//             className="flex items-center gap-2 text-gray-600 hover:text-gray-800 font-medium"
//           >
//             <FaArrowLeft />
//             Back to Home
//           </button>
//           <div className="flex items-center gap-2 text-brand-600">
//             <FaBox />
//             <span className="font-semibold">Products</span>
//           </div>
//         </div>

//         {/* Breadcrumb */}
//         <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
//           <h1 className="text-3xl font-bold text-gray-800 mb-4">
//             {selectedSubCategory || selectedCategory || 'All Products'}
//           </h1>
//           <div className="flex items-center gap-2 text-gray-600">
//             <span>Home</span>
//             <span>/</span>
//             <span>Products</span>
//             {selectedCategory && (
//               <>
//                 <span>/</span>
//                 <span className="text-brand-600 font-semibold">{selectedCategory}</span>
//               </>
//             )}
//             {selectedSubCategory && (
//               <>
//                 <span>/</span>
//                 <span className="text-brand-600 font-semibold">{selectedSubCategory}</span>
//               </>
//             )}
//           </div>
//         </div>

//         {/* Selection Info */}
//         <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
//           <h2 className="text-xl font-bold text-gray-800 mb-4">Current Selection</h2>
//           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//             <div>
//               <p className="text-gray-600 font-medium">Category:</p>
//               <p className="text-lg text-brand-600 font-semibold">
//                 {selectedCategory || 'None selected'}
//               </p>
//             </div>
//             <div>
//               <p className="text-gray-600 font-medium">Sub Category:</p>
//               <p className="text-lg text-brand-600 font-semibold">
//                 {selectedSubCategory || 'None selected'}
//               </p>
//             </div>
//           </div>
//         </div>

//         {/* Mock Products Grid */}
//         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
//           {Array.from({ length: 12 }, (_, idx) => (
//             <div key={idx} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
//               <div className="h-48 bg-gray-200 flex items-center justify-center">
//                 <FaBox className="text-4xl text-gray-400" />
//               </div>
//               <div className="p-4">
//                 <h3 className="font-semibold text-gray-800 mb-2">
//                   {selectedSubCategory || selectedCategory || 'Product'} {idx + 1}
//                 </h3>
//                 <p className="text-gray-600 text-sm mb-3">
//                   Premium quality {(selectedSubCategory || selectedCategory || 'product').toLowerCase()}
//                 </p>
//                 <div className="flex items-center justify-between">
//                   <span className="text-lg font-bold text-brand-600">₹{(idx + 1) * 299}</span>
//                   <button className="bg-brand-600 text-white px-3 py-1 rounded text-sm hover:bg-brand-600">
//                     Add to Cart
//                   </button>
//                 </div>
//               </div>
//             </div>
//           ))}
//         </div>
//       </div>
//     </div>
//   )
// }

// export default ProductScreen
