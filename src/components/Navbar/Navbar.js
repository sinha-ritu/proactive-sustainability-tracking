import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const Navbar = () => {
    const location = useLocation();
    const isActive = (path) => {
        if (path === '/') {
            return location.pathname === '/';
        }
        return location.pathname.startsWith(path);
    };

    return (
        <nav className='pt-24'>
            <div className='container'>
                <ul className="flex">
                    <li className={`p-4 ${
                                isActive('/products') ? 'bg-[#F3EEE4]' : 'bg-[#002F29] hover:text-white-600'
                            }`}>
                        <Link
                            to="/products"
                            className={`text-lg font-medium transition-colors duration-200 font-large ${
                                isActive('/products') ? 'text-[#002F29]' : 'text-[#F3EEE4] hover:text-white-600'
                            }`}
                        >
                            Products
                        </Link>
                    </li>
                    <li className={`p-4 ${
                        isActive('/') ? 'bg-[#F3EEE4]' : 'bg-[#002F29] hover:text-white-600'
                    }`}>
                        <Link
                            to="/"
                            className={`text-lg font-medium transition-colors duration-200 font-large ${
                                isActive('/') ? 'text-[#002F29]' : 'text-[#F3EEE4] hover:text-white-600'
                            }`}
                        >
                            Checkout
                        </Link>
                    </li>
                    <li className={`p-4 ml-auto ${
                                isActive('/dashboard') ? 'bg-[#F3EEE4]' : 'bg-[#002F29] hover:text-white-600'
                            }`}>
                        <Link
                            to="/dashboard"
                            className={`text-lg font-medium transition-colors duration-200 font-large ${
                                isActive('/dashboard') ? 'text-[#002F29]' : 'text-[#F3EEE4] hover:text-white-600'
                            }`}
                        >
                            Dashboard
                        </Link>
                    </li>
                </ul>
            </div>
        </nav>
    );
};

export default Navbar;
